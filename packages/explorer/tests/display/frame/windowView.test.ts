import { describe, expect, it } from 'vitest';
import type { PixelWindow } from '../../../src/@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../src/@types/overlay/OverlayView';
import { fullWindow } from '../../../src/utils/display/frame/fullWindow';
import { windowView } from '../../../src/utils/display/frame/windowView';
import { skyToFramePx } from '../../../src/utils/sky/skyToFramePx';
import { viewBasis } from '../../../src/utils/sky/viewBasis';

// Rotated, off the equator, not square, dpr 2: 2000 × 1200 device px.
const frame: OverlayView = {
    centre: [30, 40],
    fovDeg: 1,
    rotationDeg: 25,
    size: [1000, 600],
    dpr: 2,
};

describe('windowView', () => {
    it('windowView of the whole window is the view itself', () => {
        expect(windowView(frame, fullWindow(frame))).toBe(frame);
    });

    it("windowView's centre projects back to the window's centre in the frame", () => {
        const window: PixelWindow = { origin: [1200, 100], size: [500, 400] };
        const covered = windowView(frame, window);
        const [x, y] = skyToFramePx(
            viewBasis(frame.centre, frame.rotationDeg),
            frame,
            covered.centre,
        );
        // The window's centre, frame px (1450, 300) of 2000 × 1200.
        expect(Math.abs(x - 1450)).toBeLessThan(1e-6);
        expect(Math.abs(y - 300)).toBeLessThan(1e-6);
        expect(covered.rotationDeg).toBe(frame.rotationDeg);
        expect(covered.size).toEqual([250, 200]);
        // The same fov per CSS px as the frame, near enough at 1°.
        const perPx = covered.fovDeg / covered.size[0] / (frame.fovDeg / frame.size[0]);
        expect(Math.abs(perPx - 1)).toBeLessThan(1e-6);
    });
});
