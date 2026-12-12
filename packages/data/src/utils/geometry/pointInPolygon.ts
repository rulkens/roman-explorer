import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** Even-odd ray cast: true when the point lies inside the simple polygon (convex or not). */
export function pointInPolygon([x, y]: Vec2, poly: Vec2[]): boolean {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}
