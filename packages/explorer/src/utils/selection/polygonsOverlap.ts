import { pointInPolygon } from '@roman-explorer/data/geometry/pointInPolygon';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const orient = (a: Vec2, b: Vec2, c: Vec2) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

function segmentsCross(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
    return orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0;
}

/** True when two simple polygons (convex or not) share any area: a vertex inside the other, or crossing edges. */
export function polygonsOverlap(a: Vec2[], b: Vec2[]): boolean {
    if (a.some((p) => pointInPolygon(p, b)) || b.some((p) => pointInPolygon(p, a))) return true;
    return a.some((p, i) =>
        b.some((q, j) => segmentsCross(p, a[(i + 1) % a.length], q, b[(j + 1) % b.length])),
    );
}
