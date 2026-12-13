import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import type { ChunkKey } from '../../@types/levels/ChunkKey';
import type { LevelStore } from '../../@types/devServer/LevelStore';
import { encodeF16Chunk } from '../../utils/codec/encodeF16Chunk';
import { encodeF32Chunk } from '../../utils/codec/encodeF32Chunk';
import { LEVEL_MANIFEST_VERSION } from '../../utils/levels/levels.constants';
import {
    CHUNK_EXTENSION,
    EDGES_FILE,
    LEVEL_DIR_PREFIX,
    MANIFEST_FILE,
    TEMP_SUFFIX,
} from './levels.constants';

const gzipAsync = promisify(gzip);

/** A reader never sees a half-written file: it lands under a temp name, then is renamed. */
async function writeAtomic(path: string, contents: Uint8Array | string): Promise<void> {
    await writeFile(path + TEMP_SUFFIX, contents);
    await rename(path + TEMP_SUFFIX, path);
}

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
    const chunkPath = ({ fileSetName, level, cx, cy }: ChunkKey) =>
        join(dirOf(fileSetName), `${LEVEL_DIR_PREFIX}${level}`, `${cx}_${cy}${CHUNK_EXTENSION}`);
    return {
        // Only a missing file is absent; a corrupt one throws so its reason reaches the client.
        async readManifest(fileSetName) {
            const path = join(dirOf(fileSetName), MANIFEST_FILE);
            const text = await readFile(path, 'utf8').catch((error) => {
                if (error.code === 'ENOENT') return null;
                throw error;
            });
            const manifest = text === null ? null : JSON.parse(text);
            return manifest?.version === LEVEL_MANIFEST_VERSION ? manifest : null;
        },
        readChunk: async (key) => readFile(chunkPath(key)),
        readEdges: async (fileSetName) => readFile(join(dirOf(fileSetName), EDGES_FILE)),
        async write(manifest, chunks, edges) {
            const { fileSetName } = manifest.coadd;
            const dir = dirOf(fileSetName);
            const stray = chunks.find((chunk) => chunk.key.fileSetName !== fileSetName);
            if (stray)
                throw new Error(
                    `level store: a ${stray.key.fileSetName} chunk in ${fileSetName}'s write`,
                );
            // Whatever an older format left here goes, so no stale file outlives the rebuild.
            await rm(dir, { recursive: true, force: true });
            for (const levelDir of new Set(chunks.map((chunk) => dirname(chunkPath(chunk.key))))) {
                await mkdir(levelDir, { recursive: true });
            }
            for (const chunk of chunks)
                await writeAtomic(chunkPath(chunk.key), await gzipAsync(encodeF16Chunk(chunk)));
            const edgesBytes = encodeF32Chunk({ ...edges, gutter: 0 });
            await writeAtomic(join(dir, EDGES_FILE), await gzipAsync(edgesBytes));
            await writeAtomic(join(dir, MANIFEST_FILE), JSON.stringify(manifest));
        },
    };
}
