import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';

/** The overlay's texture and mesh key for a float chunk. */
export function chunkId({ fileSetName, level, cx, cy }: ChunkKey): string {
    return `${fileSetName}/${level}/${cx}_${cy}`;
}
