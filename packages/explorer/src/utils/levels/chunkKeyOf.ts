import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';

/** The key a `chunkId` was made from; splitting on `/` is safe because a file set name never holds one. */
export function chunkKeyOf(id: string): ChunkKey {
    const [fileSetName, level, cell] = id.split('/');
    const [cx, cy] = cell.split('_');
    return { fileSetName, level: Number(level), cx: Number(cx), cy: Number(cy) };
}
