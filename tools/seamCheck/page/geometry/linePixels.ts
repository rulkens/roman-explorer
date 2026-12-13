import { tanPixelToSky } from '@roman-explorer/data/geometry/tanPixelToSky';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { LinePixels } from '../../@types/LinePixels';
import type { SeamLine } from '../../@types/SeamLine';
import { CORNER_SKIP_PX, STRIP_PX } from '../../seamCheck.constants';

/**
 * The canvas pixels of a line's strips, STRIP_PX deep on each side (`a` on the `inward` side) and each tagged
 * with its depth, and of the line itself +-1 px, sampled once per device px along it. The pixel a point falls
 * in is floor(x), floor(y); a pixel two samples reach keeps the first one's depth.
 */
export function linePixels(
    { wcs, from, to, inward }: SeamLine,
    project: (sky: Vec2) => Vec2,
    width: number,
    height: number,
): LinePixels {
    const at = (t: number, shift = 0): Vec2 =>
        project(
            tanPixelToSky(wcs, [
                from[0] + t * (to[0] - from[0]) + shift * inward[0],
                from[1] + t * (to[1] - from[1]) + shift * inward[1],
            ]),
        );
    const [s0, s1] = [at(0), at(1)];
    const length = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
    const strips = { a: new Map<number, number>(), b: new Map<number, number>() };
    const on = new Set<number>();
    const index = ([x, y]: Vec2): number | null => {
        const [px, py] = [Math.floor(x), Math.floor(y)];
        return px >= 0 && py >= 0 && px < width && py < height ? py * width + px : null;
    };
    const samples: number[] = [];
    const steps = Math.ceil(length);
    for (let i = 0; i <= steps; i++) {
        const along = (i / steps) * length;
        if (along < CORNER_SKIP_PX || along > length - CORNER_SKIP_PX) continue;
        const p = at(i / steps);
        const k = index(p);
        if (k === null) continue;
        samples.push(k);
        const q = at(i / steps, 1);
        let normal: Vec2 = [-(s1[1] - s0[1]) / length, (s1[0] - s0[0]) / length];
        if (normal[0] * (q[0] - p[0]) + normal[1] * (q[1] - p[1]) < 0)
            normal = [-normal[0], -normal[1]];
        const across = (d: number) => index([p[0] + d * normal[0], p[1] + d * normal[1]]);
        const add = (strip: Map<number, number>, d: number) => {
            const j = across(d);
            if (j !== null && !strip.has(j)) strip.set(j, d);
        };
        for (let d = 1; d <= STRIP_PX; d++) {
            add(strips.a, d);
            add(strips.b, -d);
        }
        for (const j of [-1, 0, 1].map(across)) if (j !== null) on.add(j);
    }
    const tagged = (strip: Map<number, number>) => [...strip].map(([pixel, d]) => ({ pixel, d }));
    return {
        a: tagged(strips.a),
        b: tagged(strips.b),
        on: [...on],
        mid: samples[samples.length >> 1] ?? null,
    };
}
