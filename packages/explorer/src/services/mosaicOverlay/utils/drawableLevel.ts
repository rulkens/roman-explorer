import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';

/** The finest level (index in `visibleByLevel`) that has chunks on screen, all resident; null means draw the preview. */
export function drawableLevel(
    visibleByLevel: ChunkKey[][],
    isResident: (key: ChunkKey) => boolean,
): number | null {
    const level = visibleByLevel.findIndex((keys) => keys.length > 0 && keys.every(isResident));
    return level < 0 ? null : level;
}
