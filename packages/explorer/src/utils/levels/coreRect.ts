import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import { levelChunkSides } from '@roman-explorer/data/utils/levels/levelChunkSides';
import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';

/** A chunk's interior (gutter excluded) as (x0, y0, w, h) fractions of its level's core; the last chunk may be narrower. */
export function coreRect({ level, cx, cy }: ChunkKey, corePx: number, chunkPx: number): Vec4 {
    const sides = levelChunkSides(corePx, chunkPx, level);
    const levelPx = sides.reduce((sum, side) => sum + side, 0);
    return [
        (cx * chunkPx) / levelPx,
        (cy * chunkPx) / levelPx,
        sides[cx] / levelPx,
        sides[cy] / levelPx,
    ];
}
