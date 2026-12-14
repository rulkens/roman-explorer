import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { describe, expect, it } from 'vitest';
import type { PixelWindow } from '../../../src/@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../src/@types/overlay/OverlayView';
import { fullWindow } from '../../../src/utils/display/frame/fullWindow';
import { windowView } from '../../../src/utils/display/frame/windowView';
import { viewBasis } from '../../../src/utils/sky/viewBasis';

const DEG = Math.PI / 180;
// Rotated, off the equator, not square, dpr 2: 2000 × 1200 device px.
const frame: OverlayView = {
    centre: [30, 40],
    fovDeg: 1,
    rotationDeg: 25,
    size: [1000, 600],
    dpr: 2,
};

/** lib/projection.wesl's skyToClip in f64, for `view`. */
function skyToClip({ centre, rotationDeg, fovDeg, size }: OverlayView, sky: Vec2): Vec2 {
    const m = viewBasis(centre, rotationDeg);
    const [x, y, z] = toUnitVector(...sky);
    const n = [0, 1, 2].map((r) => m[r] * x + m[r + 3] * y + m[r + 6] * z);
    const cphi = Math.hypot(n[0], n[1]);
    const ch = Math.sqrt(0.5 * (1 + n[0] / cphi));
    const d = Math.sqrt(1 + cphi * ch);
    const quarter = 0.25 * fovDeg * DEG;
    const ref = (2 * Math.sin(quarter)) / Math.sqrt(1 + Math.cos(quarter));
    return [
        -(2 * cphi * (n[1] / (cphi * 2 * ch))) / d / ref,
        (n[2] / d / ref) * (size[0] / size[1]),
    ];
}

describe('windowView', () => {
    it('windowView of the whole window is the view itself', () => {
        expect(windowView(frame, fullWindow(frame))).toBe(frame);
    });

    it("windowView's centre projects back to the window's centre in the frame", () => {
        const window: PixelWindow = { origin: [1200, 100], size: [500, 400] };
        // Its centre, frame px (1450, 300) of 2000 × 1200, in the frame's clip.
        const [cx, cy] = [0.45, 0.5];
        const covered = windowView(frame, window);
        const [x, y] = skyToClip(frame, covered.centre);
        expect(Math.abs(x - cx)).toBeLessThan(1e-9);
        expect(Math.abs(y - cy)).toBeLessThan(1e-9);
        expect(covered.rotationDeg).toBe(frame.rotationDeg);
        expect(covered.size).toEqual([250, 200]);
        // The same fov per CSS px as the frame, near enough at 1°.
        const perPx = covered.fovDeg / covered.size[0] / (frame.fovDeg / frame.size[0]);
        expect(Math.abs(perPx - 1)).toBeLessThan(1e-6);
    });
});
