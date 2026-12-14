import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { PixelWindow } from '../../../@types/overlay/frame/PixelWindow';

/** The tiles across the band at row `y`: `tilePx` square, the bottom band shorter and the last tile narrower. */
export function bandTiles([width, height]: Vec2, y: number, tilePx: number): PixelWindow[] {
    const rows = Math.min(tilePx, height - y);
    return Array.from({ length: Math.ceil(width / tilePx) }, (_, i): PixelWindow => {
        const x = i * tilePx;
        return { origin: [x, y], size: [Math.min(tilePx, width - x), rows] };
    });
}
