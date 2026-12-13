import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';

/** A float chunk's string key, for the overlay's textures and meshes and the stream's run; `chunkKeyOf` reads it back. */
export function chunkId({ fileSetName, level, cx, cy }: ChunkKey): string {
    return `${fileSetName}/${level}/${cx}_${cy}`;
}
