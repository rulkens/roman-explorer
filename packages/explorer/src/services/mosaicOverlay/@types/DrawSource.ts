import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { SceneCoadd } from '../../../@types/overlay/SceneCoadd';

/**
 * One resident texture drawn this frame: a float chunk of `coadd`.
 * `id` is the texture cache's key, the chunk's `chunkId`.
 */
export type DrawSource = {
    id: string;
    coadd: SceneCoadd;
    chunk: { key: ChunkKey; manifest: LevelManifest };
};
