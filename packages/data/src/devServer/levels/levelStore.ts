import { mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import type { ChunkKey } from '../../@types/levels/ChunkKey';
import type { LevelStore } from '../../@types/devServer/LevelStore';
import { encodeF16Chunk } from '../../utils/codec/encodeF16Chunk';
import { encodeF32Chunk } from '../../utils/codec/encodeF32Chunk';
import { encodeMaskChunk } from '../../utils/codec/encodeMaskChunk';
import { LEVEL_BUILD_FIELDS } from '../../utils/levels/levels.constants';
import { sameVisits } from '../../utils/levels/sameVisits';
import {
    CHUNK_EXTENSION,
    EDGES_FILE,
    FILE_SET_PATTERN,
    LEVEL_DIR_PREFIX,
    MANIFEST_FILE,
    MASK_EXTENSION,
    RETIRED_SUFFIX,
    TEMP_SUFFIX,
} from './levels.constants';

const gzipAsync = promisify(gzip);
const removeTree = (path: string) => rm(path, { recursive: true, force: true });
/** A rejection handler that turns the fs errors with these codes into undefined and rethrows the rest. */
const ignoring =
    (...codes: string[]) =>
    (error: NodeJS.ErrnoException): undefined => {
        if (!codes.includes(error.code ?? '')) throw error;
    };

/**
 * `<root>/<fileSetName>/manifest.json`, `…/edges.f32.gz`, `…/L<k>/<cx>_<cy>.f16.gz` and its `….mask.gz`.
 * The routes validate names first; the store still refuses any name that resolves outside `root` (defence in
 * depth). Files are encoded and gzipped one chunk at a time, so a build holds one chunk's bytes, never a level's.
 */
export function createLevelStore(root: string): LevelStore {
    const dirOf = (fileSetName: string) => {
        const dir = resolve(root, fileSetName);
        if (!dir.startsWith(resolve(root) + sep))
            throw new Error(`level store: '${fileSetName}' resolves outside ${root}`);
        return dir;
    };
    const chunkPath = (dir: string, { level, cx, cy }: ChunkKey, extension = CHUNK_EXTENSION) =>
        join(dir, `${LEVEL_DIR_PREFIX}${level}`, `${cx}_${cy}${extension}`);
    // Only a missing file is absent; a corrupt one throws so its reason reaches the client.
    async function readManifest(fileSetName: string) {
        const path = join(dirOf(fileSetName), MANIFEST_FILE);
        const text = await readFile(path, 'utf8').catch((error) => {
            if (error.code === 'ENOENT') return null;
            throw error;
        });
        const manifest = text === null ? null : JSON.parse(text);
        // One built with other build constants (a version or gutter change) is absent: it rebuilds.
        const current = Object.entries(LEVEL_BUILD_FIELDS).every(
            ([key, value]) => manifest?.[key] === value,
        );
        if (!current) return null;
        return { ...manifest, visits: manifest.visits ?? [manifest.coadd.fileSetName] };
    }
    async function hasLevel(fileSetName: string, level: number) {
        if (!(await readManifest(fileSetName))) return false;
        const levelDir = join(dirOf(fileSetName), `${LEVEL_DIR_PREFIX}${level}`);
        return (await stat(levelDir).catch(ignoring('ENOENT')))?.isDirectory() ?? false;
    }
    return {
        readManifest,
        readChunk: async (key) => readFile(chunkPath(dirOf(key.fileSetName), key)),
        readMask: async (key) => readFile(chunkPath(dirOf(key.fileSetName), key, MASK_EXTENSION)),
        readEdges: async (fileSetName) => readFile(join(dirOf(fileSetName), EDGES_FILE)),
        hasLevel,
        async coaddsWithLevel(level) {
            const names = (await readdir(root).catch(ignoring('ENOENT'))) ?? [];
            const sets = names.filter((name) => FILE_SET_PATTERN.test(name));
            const held = await Promise.all(sets.map((name) => hasLevel(name, level)));
            return new Set(sets.filter((_, i) => held[i]));
        },
        /**
         * Every dev server shares the cache and dedupes builds only within itself, so the set is built in a
         * unique sibling folder and swapped in whole: a folder another server just finished is kept, never
         * wiped, and an older format's folder, a partial one this write goes finer than, or one from other visits,
         * goes in one piece.
         * A crash leaves its temp folder behind.
         */
        async write(manifest, chunks, edges) {
            const { fileSetName } = manifest.coadd;
            const dir = dirOf(fileSetName);
            const stray = chunks.find((chunk) => chunk.key.fileSetName !== fileSetName);
            if (stray)
                throw new Error(
                    `level store: a ${stray.key.fileSetName} chunk in ${fileSetName}'s write`,
                );
            if (manifest.visits[0] !== fileSetName)
                throw new Error(
                    `level store: ${fileSetName}'s visits start at ${manifest.visits[0]}, not at itself`,
                );
            await mkdir(dirname(dir), { recursive: true });
            const temp = await mkdtemp(dir + TEMP_SUFFIX);
            const retired = temp + RETIRED_SUFFIX;
            try {
                for (const levelDir of new Set(chunks.map((c) => dirname(chunkPath(temp, c.key)))))
                    await mkdir(levelDir, { recursive: true });
                // A chunk's two files gzip on the thread pool side by side: the masks cost no extra wall time.
                for (const chunk of chunks)
                    await Promise.all([
                        gzipAsync(encodeF16Chunk(chunk)).then((bytes) =>
                            writeFile(chunkPath(temp, chunk.key), bytes),
                        ),
                        gzipAsync(encodeMaskChunk(chunk)).then((bytes) =>
                            writeFile(chunkPath(temp, chunk.key, MASK_EXTENSION), bytes),
                        ),
                    ]);
                const edgesBytes = encodeF32Chunk({ ...edges, gutter: 0 });
                await writeFile(join(temp, EDGES_FILE), await gzipAsync(edgesBytes));
                await writeFile(join(temp, MANIFEST_FILE), JSON.stringify(manifest));

                const finest = Math.min(...chunks.map((chunk) => chunk.key.level));
                const existing = await readManifest(fileSetName);
                if (
                    existing &&
                    sameVisits(existing.visits, manifest.visits) &&
                    (await hasLevel(fileSetName, finest))
                )
                    return;
                await rename(dir, retired).catch(ignoring('ENOENT'));
                // A rival swap landed between the check and here: its set stays, ours goes.
                await rename(temp, dir).catch(ignoring('ENOTEMPTY', 'EEXIST'));
            } finally {
                await Promise.all([temp, retired].map(removeTree));
            }
        },
    };
}
