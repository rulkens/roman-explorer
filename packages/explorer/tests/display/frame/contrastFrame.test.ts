import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { describe, expect, it } from 'vitest';
import type { PixelWindow } from '../../../src/@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../src/@types/overlay/OverlayView';
import { contrastFrame } from '../../../src/utils/display/frame/contrastFrame';
import { fullWindow } from '../../../src/utils/display/frame/fullWindow';
import {
    LOCAL_CONTRAST_PAD_SIGMAS,
    LOCAL_CONTRAST_SIZE_STEP,
} from '../../../src/utils/display/frame/frame.constants';

const DEG = Math.PI / 180;
// 1728 × 1000 device px; zoomed out, a field of a few cells, one cell's corner.
const views: OverlayView[] = [30, 0.3, 0.02].map((fovDeg) => ({
    centre: [141.18, 26.75],
    fovDeg,
    rotationDeg: 30,
    size: [864, 500],
    dpr: 2,
}));

// lib/projection.wesl in f64, in view space (both views share the basis, so the sky point is its view vector).
const aitoffRef = (lam: number) => (2 * Math.sin(0.5 * lam)) / Math.sqrt(1 + Math.cos(0.5 * lam));
function aitoff([x, y, z]: Vec3): Vec2 {
    const cphi = Math.hypot(x, y);
    const ch = Math.sqrt(0.5 * (1 + x / cphi));
    const sh = y / (cphi * 2 * ch);
    const d = Math.sqrt(1 + cphi * ch);
    return [(2 * cphi * sh) / d, z / d];
}
/** Device px → the sky point it shows: clip, then the AIT plane, then Hammer's inverse (the shader's AIT is Hammer / √2). */
function pixelToSky({ fovDeg, size, dpr }: OverlayView, [px, py]: Vec2): Vec3 {
    const [w, h] = size.map((s) => Math.round(s * dpr));
    const ref = aitoffRef(0.5 * fovDeg * DEG);
    const hx = Math.SQRT2 * -(2 * (px / w) - 1) * ref;
    const hy = Math.SQRT2 * (1 - 2 * (py / h)) * ref * (size[1] / size[0]);
    const z = Math.sqrt(1 - (hx / 4) ** 2 - (hy / 2) ** 2);
    const lam = 2 * Math.atan2(z * hx, 2 * (2 * z * z - 1));
    const phi = Math.asin(z * hy);
    return [Math.cos(phi) * Math.cos(lam), Math.cos(phi) * Math.sin(lam), Math.sin(phi)];
}
function skyToPixel({ fovDeg, size, dpr }: OverlayView, n: Vec3): Vec2 {
    const [w, h] = size.map((s) => Math.round(s * dpr));
    const [x, y] = aitoff(n).map((v) => v / aitoffRef(0.5 * fovDeg * DEG));
    return [((1 - x) / 2) * w, ((1 - (y * size[0]) / size[1]) / 2) * h];
}

describe('contrastFrame', () => {
    it('contrastFrame maps a screen pixel to the base pixel of the same sky point', () => {
        for (const view of views) {
            const frame = contrastFrame(view, fullWindow(view), 20);
            const [bw, bh] = frame.view.size;
            for (const pixel of [[864, 500] as Vec2, [0.5, 0.5] as Vec2]) {
                const [bx, by] = skyToPixel(frame.view, pixelToSky(view, pixel));
                const u = pixel[0] * frame.uvScale[0] + frame.uvOffset[0];
                const v = pixel[1] * frame.uvScale[1] + frame.uvOffset[1];
                expect(Math.abs(u * bw - bx), `fov ${view.fovDeg} x`).toBeLessThan(0.01);
                expect(Math.abs(v * bh - by), `fov ${view.fovDeg} y`).toBeLessThan(0.01);
            }
        }
    });

    it('the base pixel is never finer than two screen pixels', () => {
        for (const view of views)
            for (const radius of [2, 20, 120]) {
                const { uvScale, view: base } = contrastFrame(view, fullWindow(view), radius);
                // Base pixels per screen pixel.
                expect(uvScale[0] * base.size[0]).toBeLessThanOrEqual(0.5 + 1e-9);
                expect(uvScale[1] * base.size[1]).toBeLessThanOrEqual(0.5 + 1e-9);
            }
    });

    it('the pad is at least three σ on every side', () => {
        for (const view of views) {
            const { uvScale, uvOffset, view: base } = contrastFrame(view, fullWindow(view), 20);
            const [bw, bh] = base.size;
            const sigmaPx = 20 / 3600 / (base.fovDeg / bw);
            const pads = [
                uvOffset[0] * bw,
                (1 - (1728 * uvScale[0] + uvOffset[0])) * bw,
                uvOffset[1] * bh,
                (1 - (1000 * uvScale[1] + uvOffset[1])) * bh,
            ];
            // Each pad is 3σ, plus at most half the LOCAL_CONTRAST_SIZE_STEP the size rounds up to.
            for (const pad of pads) {
                expect(pad, `fov ${view.fovDeg}`).toBeGreaterThan(3 * sigmaPx - 1e-3);
                expect(pad, `fov ${view.fovDeg}`).toBeLessThan(
                    3 * sigmaPx + LOCAL_CONTRAST_SIZE_STEP / 2 + 1,
                );
            }
        }
    });

    // The output pass fades the step by clamp(sigmaPx, 0, 1): a σ under two screen px (owner ruling 7) is under one base px.
    it('sigmaPx drops below 1 only when σ is under two screen px', () => {
        const [wide, mid, close] = views.map(
            (view) => contrastFrame(view, fullWindow(view), 20).sigmaPx,
        );
        // fov 30° is ~62″ per screen px against a 14″ σ; 0.3° and 0.02° are tens of px.
        expect(wide).toBeLessThan(1);
        expect(mid).toBeGreaterThanOrEqual(1);
        expect(close).toBeGreaterThanOrEqual(1);
    });

    describe('contrastFrame of a window', () => {
        const frame: OverlayView = { ...views[0], fovDeg: 0.1, size: [1200, 800], dpr: 1 };
        const tiles: PixelWindow[] = [
            // Off round numbers, so no edge lands on a base px boundary and floor and ceil differ.
            { origin: [0, 0], size: [707, 503] },
            { origin: [517, 311], size: [650, 450] },
        ];
        const whole = contrastFrame(frame, fullWindow(frame), 20);
        /** Frame px `pixel` on the base, through the sky (the AIT maps both views' planes linearly). */
        const onBase = (pixel: Vec2) => skyToPixel(whole.view, pixelToSky(frame, pixel));

        it('two overlapping tiles read the same base position for a shared frame pixel', () => {
            const [a, b] = tiles.map((tile) => {
                const { window, uvScale, uvOffset } = contrastFrame(frame, tile, 20);
                // Frame pixel (600, 400), window-local, through the uv map into the base window, then onto the base.
                return [0, 1].map(
                    (i) =>
                        window.origin[i] +
                        (([600, 400][i] - tile.origin[i]) * uvScale[i] + uvOffset[i]) *
                            window.size[i],
                );
            });
            expect(Math.abs(a[0] - b[0])).toBeLessThan(1e-9);
            expect(Math.abs(a[1] - b[1])).toBeLessThan(1e-9);
        });

        it("a tile's base window is its base extent plus the base's own pad, snapped out", () => {
            const [bw] = whole.view.size;
            const sigmaPx = 20 / 3600 / (whole.view.fovDeg / bw);
            // The base's own pad per side: where the frame's top-left corner lands on it.
            const pad = onBase([0, 0]);
            for (const tile of tiles) {
                const { window } = contrastFrame(frame, tile, 20);
                const near = onBase(tile.origin);
                const far = onBase([tile.origin[0] + tile.size[0], tile.origin[1] + tile.size[1]]);
                [0, 1].forEach((i) => {
                    const [lo, hi] = [window.origin[i], window.origin[i] + window.size[i]];
                    expect(Number.isInteger(lo)).toBe(true);
                    expect(lo).toBeLessThanOrEqual(near[i] - LOCAL_CONTRAST_PAD_SIGMAS * sigmaPx);
                    expect(hi).toBeGreaterThanOrEqual(far[i] + LOCAL_CONTRAST_PAD_SIGMAS * sigmaPx);
                    expect(lo).toBeLessThanOrEqual(near[i] - pad[i] + 1e-6);
                    expect(lo).toBeGreaterThan(near[i] - pad[i] - 1);
                    expect(hi).toBeGreaterThanOrEqual(far[i] + pad[i] - 1e-6);
                    expect(hi).toBeLessThan(far[i] + pad[i] + 1);
                });
            }
        });
    });
});
