import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import type { ChunkKey } from '../../@types/levels/ChunkKey';
import type { LevelStore } from '../../@types/devServer/LevelStore';
import { encodeF16Chunk } from '../../utils/codec/encodeF16Chunk';
import { encodeF32Chunk } from '../../utils/codec/encodeF32Chunk';
import { LEVEL_BUILD_FIELDS } from '../../utils/levels/levels.constants';
import {
    CHUNK_EXTENSION,
    EDGES_FILE,
    LEVEL_DIR_PREFIX,
    MANIFEST_FILE,
    RETIRED_SUFFIX,
    TEMP_SUFFIX,
} from './levels.constants';

const gzipAsync = promisify(gzip);
const removeTree = (path: string) => rm(path, { recursive: true, force: true });
/** A rejection handler that swallows the fs errors with these codes and rethrows the rest. */
const ignoring =
    (...codes: string[]) =>
    (error: NodeJS.ErrnoException) => {
        if (!codes.includes(error.code ?? '')) throw error;
    };

/**
 * `<root>/<fileSetName>/manifest.json`, `…/edges.f32.gz`, `…/L<k>/<cx>_<cy>.f16.gz`. The routes validate
 * names first; the store still refuses any name that resolves outside `root` (defence in depth). Files are
 * encoded and gzipped one at a time, so a build holds one chunk's f16 and gzip bytes, never a level's.
 */
export function createLevelStore(root: string): LevelStore {
    const dirOf = (fileSetName: string) => {
        const dir = resolve(root, fileSetName);
        if (!dir.startsWith(resolve(root) + sep))
            throw new Error(`level store: '${fileSetName}' resolves outside ${root}`);
        return dir;
    };
    const chunkPath = (dir: string, { level, cx, cy }: ChunkKey) =>
        join(dir, `${LEVEL_DIR_PREFIX}${level}`, `${cx}_${cy}${CHUNK_EXTENSION}`);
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
        return current ? manifest : null;
    }
    return {
        readManifest,
        readChunk: async (key) => readFile(chunkPath(dirOf(key.fileSetName), key)),
        readEdges: async (fileSetName) => readFile(join(dirOf(fileSetName), EDGES_FILE)),
        /**
         * Every dev server shares the cache and dedupes builds only within itself, so the set is built in a
         * unique sibling folder and swapped in whole: a folder another server just finished is kept, never
         * wiped, and an older format's folder goes in one piece. A crash leaves its temp folder behind.
         */
        async write(manifest, chunks, edges) {
            const { fileSetName } = manifest.coadd;
            const dir = dirOf(fileSetName);
            const stray = chunks.find((chunk) => chunk.key.fileSetName !== fileSetName);
            if (stray)
                throw new Error(
                    `level store: a ${stray.key.fileSetName} chunk in ${fileSetName}'s write`,
                );
            await mkdir(dirname(dir), { recursive: true });
            const temp = await mkdtemp(dir + TEMP_SUFFIX);
            const retired = temp + RETIRED_SUFFIX;
            try {
                for (const levelDir of new Set(chunks.map((c) => dirname(chunkPath(temp, c.key)))))
                    await mkdir(levelDir, { recursive: true });
                for (const chunk of chunks)
                    await writeFile(
                        chunkPath(temp, chunk.key),
                        await gzipAsync(encodeF16Chunk(chunk)),
                    );
                const edgesBytes = encodeF32Chunk({ ...edges, gutter: 0 });
                await writeFile(join(temp, EDGES_FILE), await gzipAsync(edgesBytes));
                await writeFile(join(temp, MANIFEST_FILE), JSON.stringify(manifest));

                if (await readManifest(fileSetName)) return;
                await rename(dir, retired).catch(ignoring('ENOENT'));
                // A rival swap landed between the check and here: its set stays, ours goes.
                await rename(temp, dir).catch(ignoring('ENOTEMPTY', 'EEXIST'));
            } finally {
                await Promise.all([temp, retired].map(removeTree));
            }
        },
    };
}
