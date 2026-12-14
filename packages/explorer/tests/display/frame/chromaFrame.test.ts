import { describe, expect, it } from 'vitest';
import type { PixelWindow } from '../../../src/@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../src/@types/overlay/OverlayView';
import { chromaFrame } from '../../../src/utils/display/frame/chromaFrame';
import { fullWindow } from '../../../src/utils/display/frame/fullWindow';

const DEG = Math.PI / 180;
const RADIUS = 0.15;
/** A 1728 × 1000 device px view whose fov puts RADIUS arcsec at `sigmaPx` device px at the centre (the AIT plane
 * contrastFrame measures in: a plane unit is √2 rad, the half width 2√2 sin(fov / 8)). */
const viewAt = (sigmaPx: number): OverlayView => {
    const sigmaPlane = (RADIUS / 3600) * DEG * Math.SQRT1_2;
    const halfWidth = (sigmaPlane * 1728) / (2 * sigmaPx);
    const fovDeg = (8 * Math.asin(halfWidth / (2 * Math.SQRT2))) / DEG;
    return { centre: [141.18, 26.75], fovDeg, rotationDeg: 0, size: [864, 500], dpr: 2 };
};

describe('chromaFrame', () => {
    it('halves the screen while σ fits', () => {
        const frame = chromaFrame(viewAt(3), fullWindow(viewAt(3)), RADIUS);
        expect(frame.factor).toBe(2);
        expect(frame.sigmaPx).toBeCloseTo(1.5, 9);
        expect(frame.size).toEqual([864, 500]);
        expect(frame.uvScale).toEqual([1 / 1728, 1 / 1000]);
        expect(frame.uvOffset).toEqual([0, 0]);
    });

    it('coarsens past CHROMA_SIGMA_MAX_PX', () => {
        // 9.6 px, not the plan's 10: 10 sits on the ceil's edge, where float rounding picks 5 or 6.
        const frame = chromaFrame(viewAt(9.6), fullWindow(viewAt(9.6)), RADIUS);
        expect(frame.factor).toBe(5);
        expect(frame.sigmaPx).toBeCloseTo(1.92, 9);
        expect(frame.size).toEqual([346, 200]);
        expect(frame.uvScale).toEqual([1 / 1730, 1 / 1000]);
    });

    it('at radius 0 is off', () => {
        expect(chromaFrame(viewAt(3), fullWindow(viewAt(3)), 0).sigmaPx).toBe(0);
    });

    describe('chromaFrame of a window', () => {
        const frame: OverlayView = { ...viewAt(3), fovDeg: 0.1, size: [1200, 800], dpr: 1 };
        const { factor } = chromaFrame(frame, fullWindow(frame), 20);

        it('a frame pixel reads the same coarse coordinate from any snapped window holding it', () => {
            const tiles: PixelWindow[] = [
                { origin: [0, 0], size: [700, 500] },
                { origin: [15 * factor, 9 * factor], size: [1200 - 15 * factor, 800 - 9 * factor] },
            ];
            const coordinates = tiles.map((tile) => {
                const { uvScale, uvOffset, size } = chromaFrame(frame, tile, 20);
                return [600, 400].map((px, i) => {
                    // The target covers the window, with less than one texel to spare.
                    expect(size[i] * factor).toBeGreaterThanOrEqual(tile.size[i]);
                    expect((size[i] - 1) * factor).toBeLessThan(tile.size[i]);
                    // On the frame's coarse grid, where texel t spans frame px from t · f.
                    const uv = (px - tile.origin[i]) * uvScale[i] + uvOffset[i];
                    return tile.origin[i] / factor + uv * size[i];
                });
            });
            expect(factor).toBeGreaterThan(2);
            coordinates[0].forEach((c, i) => {
                expect(Math.abs(c - coordinates[1][i])).toBeLessThan(1e-9);
                expect(Math.abs(c * factor - [600, 400][i])).toBeLessThan(1e-9);
            });
        });

        it('throws for an origin off the coarse grid', () => {
            const tile: PixelWindow = { origin: [factor + 1, 0], size: [500, 500] };
            expect(() => chromaFrame(frame, tile, 20)).toThrow();
        });
    });
});
