/** Chunk widths along one axis of level `level` (the last may be narrower); the count is the length. */
export function levelChunkSides(corePx: number, chunkPx: number, level: number): number[] {
    const levelPx = Math.ceil(corePx / 2 ** level);
    return Array.from({ length: Math.ceil(levelPx / chunkPx) }, (_, i) =>
        Math.min(chunkPx, levelPx - i * chunkPx),
    );
}
