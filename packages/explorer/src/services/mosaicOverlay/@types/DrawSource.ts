import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { SceneCell } from '../../../@types/overlay/SceneCell';
import type { SceneCoadd } from '../../../@types/overlay/SceneCoadd';

/** One resident texture drawn this frame (`id`, as the texture cache keys it): a float chunk of `coadd`, or the cell's preview when `chunk` is null. */
export type DrawSource = {
    id: string;
    coadd: SceneCoadd;
    cell: SceneCell;
    chunk: { key: ChunkKey; manifest: LevelManifest } | null;
};
