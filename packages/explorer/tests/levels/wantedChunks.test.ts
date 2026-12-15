import { describe, expect, it } from 'vitest';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { wantedChunks } from '../../src/store/mosaic/mosaicSaga/utils/wantedChunks';
import { targetLevel } from '../../src/utils/levels/targetLevel';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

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
// A cell's corners around its coadd's centre, for nearestFirst.
const cornersAt = ([ra, dec]: number[]): Vec2[] => [
    [ra - 0.2, dec - 0.2],
    [ra + 0.2, dec - 0.2],
    [ra + 0.2, dec + 0.2],
    [ra - 0.2, dec + 0.2],
];
const sceneOf = (...manifests: LevelManifest[]): OverlayScene => ({
    cells: manifests.map((manifest) => ({
        name: manifest.coadd.fileSetName,
        corners: cornersAt(manifest.wcs.crval),
        coadds: [{ filter: 'F158', ref: manifest.coadd, manifest }],
    })),
});

describe('targetLevel', () => {
    const m = manifestAt(10, 'a');
    // device pixel = fov / 1000; level 2's pixel is 4e-4 deg
    it('is a ≤ classifier', () => {
        expect(targetLevel(m, viewOf(4e-4 * 1000))).toBe(2);
        expect(targetLevel(m, viewOf(4.4e-4 * 1000))).toBe(2);
        expect(targetLevel(m, viewOf(3.6e-4 * 1000))).toBe(1);
    });
    it('clamps to the pyramid', () => {
        expect(targetLevel(m, viewOf(1e-6))).toBe(0);
        expect(targetLevel(m, viewOf(300))).toBe(5);
    });
    it('targetLevel reaches level 0 from the view alone', () => {
        // A screen pixel of 1e-4 deg, the manifest's own.
        expect(targetLevel(m, viewOf(1e-4 * 1000))).toBe(0);
    });
});

describe('wantedChunks', () => {
    it('puts coarse levels first and leaves out what is off screen', () => {
        const keys = wantedChunks(
            sceneOf(manifestAt(10, 'near'), manifestAt(15, 'far')),
            viewOf(0.5),
        );
        expect(keys.length).toBeGreaterThan(0);
        expect(new Set(keys.map((k) => k.fileSetName))).toEqual(new Set(['near']));
        expect(keys[0].level).toBe(5);
        const levels = keys.map((k) => k.level);
        expect(levels).toEqual([...levels].sort((a, b) => b - a));
    });

    it('goes centre outwards within a level', () => {
        // fov 0.02 deg: level 0 pixel 1e-4 > 2e-5 device pixel, so the target is 0
        const level0 = wantedChunks(sceneOf(manifestAt(10, 'a')), viewOf(0.02)).filter(
            (k) => k.level === 0,
        );
        // view centre = crval = pixel (2399.5, 2399.5), a corner shared by chunks (3,3) and (4,4) etc.; nudge into (4,4)
        const nudged = wantedChunks(
            sceneOf(manifestAt(10, 'a')),
            viewOf(0.02, [10 - 0.005, 20 + 0.005]),
        ).filter((k) => k.level === 0);
        expect(level0.length).toBeGreaterThan(0);
        expect(nudged[0]).toMatchObject({ cx: 4, cy: 4 });
    });

    it('takes the whole view to one level, the finest any coadd needs', () => {
        // device pixel 4.4e-4 deg: a 1e-4 deg coadd wants level 2, a 2.1e-4 deg one level 1 on its own.
        const view = viewOf(0.44);
        const fine = manifestAt(10, 'fine');
        const coarse = manifestAt(10, 'coarse', 2.1e-4);
        expect([targetLevel(fine, view), targetLevel(coarse, view)]).toEqual([2, 1]);
        const keys = wantedChunks(sceneOf(fine, coarse), view);
        const finest = (name: string) =>
            Math.min(...keys.filter((k) => k.fileSetName === name).map((k) => k.level));
        expect([finest('fine'), finest('coarse')]).toEqual([1, 1]);
    });

    it('wants the coadd nearest the view centre first within a level', () => {
        // Scene order far first; a 1 deg view at ra 10.25 sees both, 'near' (ra 10.3) closer.
        const keys = wantedChunks(
            sceneOf(manifestAt(10, 'far'), manifestAt(10.3, 'near')),
            viewOf(1, [10.25, 20]),
        );
        expect(new Set(keys.map((k) => k.fileSetName))).toEqual(new Set(['far', 'near']));
        for (const level of new Set(keys.map((k) => k.level))) {
            const names = keys.filter((k) => k.level === level).map((k) => k.fileSetName);
            expect(names.lastIndexOf('near')).toBeLessThan(names.indexOf('far'));
        }
    });
});
