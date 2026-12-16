import type { Mat3 } from '@roman-explorer/shared/@types/math/Mat3';
import { describe, expect, it } from 'vitest';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import { packView } from '../../src/services/mosaicOverlay/utils/packView';
import { fullWindow } from '../../src/utils/display/frame/fullWindow';

const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const view: OverlayView = { centre: [0, 0], fovDeg: 1, rotationDeg: 0, size: [100, 50], dpr: 1 };

describe('packView', () => {
    it('packView packs the whole frame as an identity window', () => {
        const packed = packView(IDENTITY, view, fullWindow(view));
        expect(packed.byteLength).toBe(80);
        expect([...packed.subarray(16, 20)]).toEqual([1, 1, 0, 0]);
    });

    it("packView maps a window's centre to the clip origin", () => {
        // The top-right quarter: clip x 0 … 1 and y 0 … 1 stretch to −1 … 1.
        const packed = packView(IDENTITY, view, { origin: [50, 0], size: [50, 25] });
        expect([...packed.subarray(16, 20)]).toEqual([2, 2, -1, -1]);
    });
});
