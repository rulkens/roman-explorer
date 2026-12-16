import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { SkyPolygon } from '../../@types/sky/SkyPolygon';

/**
 * The closed polygon with `samples` points per edge along each edge's great circle (slerp), each edge's start vertex
 * first. Its edges bow away from the corners off the equator, so its extent can pass theirs.
 */
export function densifyPolygon(polygon: SkyPolygon, samples: number): Vec2[] {
    return polygon.flatMap((vertex, i) => {
        const a = toUnitVector(...vertex);
        const b = toUnitVector(...polygon[(i + 1) % polygon.length]);
        const angle = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
        if (angle === 0) return [vertex];
        return Array.from({ length: samples }, (_, k): Vec2 => {
            const [wa, wb] = [k / samples, 1 - k / samples].map(
                (t) => Math.sin(t * angle) / Math.sin(angle),
            );
            const [x, y, z] = [0, 1, 2].map((c) => wb * a[c] + wa * b[c]);
            return [Math.atan2(y, x) / DEG, Math.asin(z) / DEG];
        });
    });
}
