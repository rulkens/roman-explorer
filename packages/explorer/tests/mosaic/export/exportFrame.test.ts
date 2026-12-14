import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { describe, expect, it } from 'vitest';
import type { OverlayView } from '../../../src/@types/overlay/OverlayView';
import { windowView } from '../../../src/utils/display/frame/windowView';
import { exportFrame } from '../../../src/utils/mosaic/export/exportFrame';
import { selectionOutline } from '../../../src/utils/mosaic/export/selectionOutline';
import { skyToFramePx } from '../../../src/utils/sky/skyToFramePx';
import { viewBasis } from '../../../src/utils/sky/viewBasis';

const DEG = Math.PI / 180;
// The skycell cdelt: 0.055″.
const PIXEL_DEG = 1.5277777e-5;

/** The sky at frame px `[x, y]`, through windowView's inverse AIT (a 1 px window centred there). */
function skyAt(frame: OverlayView, [x, y]: Vec2): Vec2 {
    return windowView(frame, { origin: [x - 0.5, y - 0.5], size: [1, 1] }).centre;
}

/** Great-circle separation in arcsec, by the cross product: exact for tiny angles, where acos is not. */
function arcsecBetween(a: Vec2, b: Vec2): number {
    const [u, v] = [toUnitVector(...a), toUnitVector(...b)];
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    return (Math.asin(Math.hypot(...cross)) / DEG) * 3600;
}

describe('exportFrame', () => {
    it('an equatorial box is 0.055″ per px at its centre at L0, 0.44″ at L3', () => {
        const box: Vec2[] = [
            [9.95, -0.05],
            [10.05, -0.05],
            [10.05, 0.05],
            [9.95, 0.05],
        ];
        // 0.1° / 0.055″ = 6545.5 px, rounded up; at L3 the pixel is 8× wider: 818.2 → 819.
        const cases: [number, number, number][] = [
            [0, 6546, 0.055],
            [3, 819, 0.44],
        ];
        for (const [level, edge, arcsec] of cases) {
            const frame = exportFrame(box, PIXEL_DEG, level);
            expect(frame.size).toEqual([edge, edge]);
            const centre: Vec2 = [edge / 2, edge / 2];
            const sky = skyAt(frame, centre);
            const right = skyAt(frame, [centre[0] + 1, centre[1]]);
            const below = skyAt(frame, [centre[0], centre[1] + 1]);
            expect(Math.abs(arcsecBetween(sky, right) - arcsec)).toBeLessThan(1e-6);
            expect(Math.abs(arcsecBetween(sky, below) - arcsec)).toBeLessThan(1e-6);
        }
    });

    it('north is up and east is left', () => {
        // Lopsided, off the equator: the frame must still hold every vertex.
        const outline: Vec2[] = [
            [200, 30],
            [200.3, 30.1],
            [200.1, 30.4],
            [199.9, 30.2],
        ];
        const frame = exportFrame(outline, PIXEL_DEG, 2);
        const [width, height] = frame.size;
        const m = viewBasis(frame.centre, frame.rotationDeg);
        const px = outline.map((vertex) => skyToFramePx(m, frame, vertex));
        // The forward AIT and windowView's inverse agree, so the halves below are the frame's own.
        px.forEach((p, i) => expect(arcsecBetween(skyAt(frame, p), outline[i])).toBeLessThan(1e-6));
        expect(px[2][1]).toBeLessThan(height / 2);
        expect(px[1][0]).toBeLessThan(width / 2);
        for (const [x, y] of px) {
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThanOrEqual(width);
            expect(y).toBeGreaterThanOrEqual(0);
            expect(y).toBeLessThanOrEqual(height);
        }
    });

    it('a drawn area near the pole holds its edges, which bow past the corners', () => {
        // 2° wide on the sky at dec 80 (11.52° of ra), corners at dec 79 and 81.
        const box: Vec2[] = [
            [4.24, 79],
            [15.76, 79],
            [15.76, 81],
            [4.24, 81],
        ];
        const corners = exportFrame(box, PIXEL_DEG, 0);
        const outline = selectionOutline({ kind: 'area', polygon: box }, []);
        const frame = exportFrame(outline, PIXEL_DEG, 0);
        expect(frame.size[1]).toBeGreaterThan(corners.size[1]);
        const [width, height] = frame.size;
        const m = viewBasis(frame.centre, frame.rotationDeg);
        for (const [x, y] of outline.map((point) => skyToFramePx(m, frame, point))) {
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThanOrEqual(width);
            expect(y).toBeGreaterThanOrEqual(0);
            expect(y).toBeLessThanOrEqual(height);
        }
    });
});
