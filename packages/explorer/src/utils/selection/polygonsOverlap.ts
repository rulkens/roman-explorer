import type { PlanePoint } from '../../@types/selection/PlanePoint';

function pointInPolygon([x, y]: PlanePoint, poly: PlanePoint[]): boolean {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}

const orient = (a: PlanePoint, b: PlanePoint, c: PlanePoint) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

function segmentsCross(a: PlanePoint, b: PlanePoint, c: PlanePoint, d: PlanePoint): boolean {
    return orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0;
}

/** True when two simple polygons (convex or not) share any area: a vertex inside the other, or crossing edges. */
export function polygonsOverlap(a: PlanePoint[], b: PlanePoint[]): boolean {
    if (a.some((p) => pointInPolygon(p, b)) || b.some((p) => pointInPolygon(p, a))) return true;
    return a.some((p, i) =>
        b.some((q, j) => segmentsCross(p, a[(i + 1) % a.length], q, b[(j + 1) % b.length])),
    );
}
