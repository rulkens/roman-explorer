import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { describe, expect, it } from 'vitest';
import type { MosaicDisplay } from '../../src/@types/mosaic/display/MosaicDisplay';
import type { DrawSource } from '../../src/services/mosaicOverlay/@types/DrawSource';
import { drawBackground } from '../../src/services/mosaicOverlay/utils/drawBackground';

// A TAN coadd at 1″/px, north up (CD = diag(−s, s)), its crpix on chunk (0, 0)'s interior centre, which is also the
// plane's centre: a pixel dx along x is ξ = −s·dx exactly, so the plane is linear in the chunk's pixels.
const S_ARCMIN = 1 / 60;
const manifest = {
    filter: 'F158',
    corePx: 4800,
    chunkPx: 600,
    wcs: { crval: [10, 20], crpix: [299.5, 299.5], cd: [-S_ARCMIN / 60, 0, 0, S_ARCMIN / 60] },
} as unknown as LevelManifest;
const source = (fileSetName: string, level = 0, cx = 0, cy = 0) =>
    ({
        coadd: { ref: { fileSetName } },
        chunk: { key: { level, cx, cy }, manifest },
    }) as unknown as DrawSource;
const [C, A, B] = [0.7, 0.02, -0.01];
const plane = { centre: toUnitVector(10, 20), coefficients: [C, A, B] as Vec3 };
const display = (planes: MosaicDisplay['planes']) =>
    ({ offsets: { a: 0.3 }, planes }) as unknown as MosaicDisplay;
const expectClose = (got: Vec3, want: Vec3) =>
    want.forEach((w, k) =>
        expect(Math.abs(got[k] - w)).toBeLessThanOrEqual(1e-9 * Math.abs(w) + 1e-15),
    );

describe('drawBackground', () => {
    it("is the coadd's offset with no slope where its filter has no plane", () => {
        expect(drawBackground(display({}), source('a'))).toEqual([0.3, 0, 0]);
        expect(drawBackground(display({}), source('b'))).toEqual([0, 0, 0]);
    });

    it("a plane's background along a chunk follows its WCS", () => {
        // c0 stays in the data (the sky the stretch measured), so a chunk on the plane's centre adds no constant.
        const span = 600;
        expectClose(drawBackground(display({ F158: plane }), source('a')), [
            0.3,
            -A * S_ARCMIN * span,
            B * S_ARCMIN * span,
        ]);
        // Level 1, chunk (1, 2): span 1200 core px, centre (1799.5, 2999.5), 1500 and 2700 px from crpix.
        const [dx, dy] = [1500, 2700];
        expectClose(drawBackground(display({ F158: plane }), source('a', 1, 1, 2)), [
            0.3 + A * -S_ARCMIN * dx + B * S_ARCMIN * dy,
            -A * S_ARCMIN * 2 * span,
            B * S_ARCMIN * 2 * span,
        ]);
    });
});
