import type { PixelRect } from '../../../@types/sky/PixelRect';
import type { SkyPolygon } from '../../../@types/sky/SkyPolygon';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * The rectangle's outline as a sky polygon: `perSide` samples along each edge, so the box keeps
 * its curved sky outline. Null when `worldAt` has no answer for any sample (off the projection).
 */
export function sampleRectEdges(
    { x, y, w, h }: PixelRect,
    worldAt: (x: number, y: number) => Vec2 | null,
    perSide: number,
): SkyPolygon | null {
    const corners = [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
    ];
    const polygon: SkyPolygon = [];
    for (let side = 0; side < corners.length; side++) {
        const [x0, y0] = corners[side];
        const [x1, y1] = corners[(side + 1) % corners.length];
        for (let k = 0; k < perSide; k++) {
            const t = k / perSide;
            const point = worldAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
            if (!point) return null;
            polygon.push(point);
        }
    }
    return polygon;
}
