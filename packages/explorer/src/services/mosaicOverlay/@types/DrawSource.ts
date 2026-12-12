import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { SceneCell } from '../../../@types/overlay/SceneCell';

/** One resident texture drawn this frame (`id`, as the texture cache keys it): a float chunk, or the cell's preview when `chunk` is null. */
export type DrawSource = {
    id: string;
    filter: FilterId;
    cell: SceneCell;
    chunk: { key: ChunkKey; manifest: LevelManifest } | null;
};
