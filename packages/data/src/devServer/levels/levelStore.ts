import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import type { ChunkKey } from '../../@types/levels/ChunkKey';
import type { LevelStore } from '../../@types/devServer/LevelStore';
import { encodeChunk } from '../../utils/levels/encodeChunk';
import { LEVEL_BUILD_FIELDS } from '../../utils/levels/levels.constants';
import {
    CHUNK_EXTENSION,
    EDGES_FILE,
    LEVEL_DIR_PREFIX,
    MANIFEST_FILE,
    TEMP_SUFFIX,
} from './levels.constants';

/** A reader never sees a half-written file: it lands under a temp name, then is renamed. */
async function writeAtomic(path: string, contents: Uint8Array | string): Promise<void> {
    await writeFile(path + TEMP_SUFFIX, contents);
    await rename(path + TEMP_SUFFIX, path);
}

/**
 * `<root>/<fileSetName>/manifest.json`, `…/edges.f32`, `…/L<k>/<cx>_<cy>.f32`. The routes validate
 * names first; the store still refuses any name that resolves outside `root` (defence in depth).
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
            // One built with other build constants (a version or gutter change) is absent: it rebuilds.
            const current = Object.entries(LEVEL_BUILD_FIELDS).every(
                ([key, value]) => manifest?.[key] === value,
            );
            return current ? manifest : null;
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
            for (const levelDir of new Set(chunks.map((chunk) => dirname(chunkPath(chunk.key))))) {
                await mkdir(levelDir, { recursive: true });
            }
            for (const chunk of chunks) await writeAtomic(chunkPath(chunk.key), encodeChunk(chunk));
            await writeAtomic(join(dir, EDGES_FILE), encodeChunk({ ...edges, gutter: 0 }));
            await writeAtomic(join(dir, MANIFEST_FILE), JSON.stringify(manifest));
        },
    };
}
