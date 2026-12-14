import { describe, expect, it } from 'vitest';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { wantedChunks } from '../../src/store/mosaic/mosaicSaga/utils/wantedChunks';
import { targetLevel } from '../../src/utils/levels/targetLevel';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';

const PIXEL_DEG = 1e-4;
const manifestAt = (ra: number, name: string, pixelDeg = PIXEL_DEG): LevelManifest =>
    ({
        coadd: { program: 1, fileSetName: name },
        corePx: 4800,
        chunkPx: 600,
        levels: 6,
        wcs: { crval: [ra, 20], crpix: [2399.5, 2399.5], cd: [-pixelDeg, 0, 0, pixelDeg] },
    }) as unknown as LevelManifest;

const viewOf = (fovDeg: number, centre: [number, number] = [10, 20]): OverlayView => ({
    centre,
    fovDeg,
    rotationDeg: 0,
    size: [1000, 500],
    dpr: 1,
});
const sceneOf = (...manifests: LevelManifest[]): OverlayScene => ({
    cells: manifests.map((manifest) => ({
        name: manifest.coadd.fileSetName,
        corners: [],
        coadds: [{ filter: 'F158', ref: manifest.coadd, manifest }],
    })),
});

describe('targetLevel', () => {
    const m = manifestAt(10, 'a');
    // device pixel = fov / 1000; level 2's pixel is 4e-4 deg
    it('is a ≤ classifier', () => {
        expect(targetLevel(m, viewOf(4e-4 * 1000), 0)).toBe(2);
        expect(targetLevel(m, viewOf(4.4e-4 * 1000), 0)).toBe(2);
        expect(targetLevel(m, viewOf(3.6e-4 * 1000), 0)).toBe(1);
    });
    it('clamps to the pyramid', () => {
        expect(targetLevel(m, viewOf(1e-6), 0)).toBe(0);
        expect(targetLevel(m, viewOf(300), 0)).toBe(5);
    });
    it("targetLevel stops at the plan's finest level", () => {
        // A screen pixel of 1e-4 deg, the manifest's own: level 0.
        expect(targetLevel(m, viewOf(1e-4 * 1000), 0)).toBe(0);
        expect(targetLevel(m, viewOf(1e-4 * 1000), 3)).toBe(3);
    });
    it('targetLevel leaves a coarser level alone', () => {
        // A screen pixel of 16e-4 deg, level 4's.
        expect(targetLevel(m, viewOf(16e-4 * 1000), 3)).toBe(4);
    });
});

describe('wantedChunks', () => {
    it('puts coarse levels first and leaves out what is off screen', () => {
        const keys = wantedChunks(
            sceneOf(manifestAt(10, 'near'), manifestAt(15, 'far')),
            viewOf(0.5),
            0,
        );
        expect(keys.length).toBeGreaterThan(0);
        expect(new Set(keys.map((k) => k.fileSetName))).toEqual(new Set(['near']));
        expect(keys[0].level).toBe(5);
        const levels = keys.map((k) => k.level);
        expect(levels).toEqual([...levels].sort((a, b) => b - a));
    });

    it('goes centre outwards within a level', () => {
        // fov 0.02 deg: level 0 pixel 1e-4 > 2e-5 device pixel, so the target is 0
        const level0 = wantedChunks(sceneOf(manifestAt(10, 'a')), viewOf(0.02), 0).filter(
            (k) => k.level === 0,
        );
        // view centre = crval = pixel (2399.5, 2399.5), a corner shared by chunks (3,3) and (4,4) etc.; nudge into (4,4)
        const nudged = wantedChunks(
            sceneOf(manifestAt(10, 'a')),
            viewOf(0.02, [10 - 0.005, 20 + 0.005]),
            0,
        ).filter((k) => k.level === 0);
        expect(level0.length).toBeGreaterThan(0);
        expect(nudged[0]).toMatchObject({ cx: 4, cy: 4 });
    });

    it('takes the whole view to one level, the finest any coadd needs', () => {
        // device pixel 4.4e-4 deg: a 1e-4 deg coadd wants level 2, a 2.1e-4 deg one level 1 on its own.
        const view = viewOf(0.44);
        const fine = manifestAt(10, 'fine');
        const coarse = manifestAt(10, 'coarse', 2.1e-4);
        expect([targetLevel(fine, view, 0), targetLevel(coarse, view, 0)]).toEqual([2, 1]);
        const keys = wantedChunks(sceneOf(fine, coarse), view, 0);
        const finest = (name: string) =>
            Math.min(...keys.filter((k) => k.fileSetName === name).map((k) => k.level));
        expect([finest('fine'), finest('coarse')]).toEqual([1, 1]);
    });
});
