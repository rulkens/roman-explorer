import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { cutEdges } from '@roman-explorer/data/utils/levels/cutEdges';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { describe, expect, it } from 'vitest';
import type { MeasuredPools } from '../../../src/@types/mosaic/MeasuredPools';
import { backgroundPlanes } from '../../../src/utils/seams/backgroundPlanes';

// 2 × 2 coadds of an 80 px core at 1″/px, their centres ±40 px about crval, so the mean centre is crval and the
// plane's (ξ, η) are the WCS's own intermediate coordinates: ξ = −s·dx and η = s·dy, in arcmin.
const S = 1 / 3600;
const [CORE, CROP, BIN] = [80, 10, 10];
const FULL = CORE + 2 * CROP;
const CRVAL = [10, 20];
const TRUTH: Vec3 = [1, 0.02, -0.01];
const SIGMA0 = 0.1;
const POOLS: MeasuredPools = {
    stats: { F158: { min: Math.asinh(1) - 0.1, max: Math.asinh(1) + 0.1, counts: [1, 1] } },
    sigmas: { F158: [[SIGMA0]] },
};
const OFFSETS: [string, number, number][] = [
    ['a', -40, -40],
    ['b', 40, -40],
    ['c', -40, 40],
    ['d', 40, 40],
];
type Value = (name: string, col: number, row: number, plane: number) => number;

function mosaic(value: Value = (_n, _c, _r, plane) => plane) {
    const manifests: LevelManifest[] = [];
    const edges: Record<string, LevelImage> = {};
    for (const [name, ox, oy] of OFFSETS) {
        const crpix = [(CORE - 1) / 2 - ox, (CORE - 1) / 2 - oy];
        manifests.push({
            coadd: { fileSetName: name },
            filter: 'F158',
            corePx: CORE,
            edgeBin: BIN,
            wcs: { crval: CRVAL, crpix, cd: [-S, 0, 0, S] },
        } as unknown as LevelManifest);
        const data = new Float32Array(FULL * FULL);
        for (let row = 0; row < FULL; row++)
            for (let col = 0; col < FULL; col++) {
                const xi = -S * (col - CROP - crpix[0]) * 60;
                const eta = S * (row - CROP - crpix[1]) * 60;
                data[row * FULL + col] = value(
                    name,
                    col,
                    row,
                    TRUTH[0] + TRUTH[1] * xi + TRUTH[2] * eta,
                );
            }
        edges[name] = cutEdges(
            { width: FULL, height: FULL, data: new Float32Array(data) },
            2 * CROP,
            BIN,
        );
    }
    return { manifests, edges };
}

const expectPlane = (got: Vec3 | undefined, want: Vec3, tolerance: number) =>
    want.forEach((w, k) => expect(Math.abs(got![k] - w)).toBeLessThan(tolerance));

describe('backgroundPlanes', () => {
    it('a tilted mosaic recovers its plane', () => {
        const { manifests, edges } = mosaic();
        const { F158 } = backgroundPlanes(manifests, edges, {}, POOLS);
        expectPlane(F158.coefficients, TRUTH, 1e-6);
        expectPlane(F158.centre, toUnitVector(CRVAL[0], CRVAL[1]), 1e-12);
    });

    it('a bright blob does not tilt the plane', () => {
        // A disc in coadd a's xLow strip, 50 σ₀ over the sky.
        const { manifests, edges } = mosaic((name, col, row, plane) =>
            name === 'a' && Math.hypot(col - 5, row - 50) < 12 ? plane + 50 * SIGMA0 : plane,
        );
        expectPlane(backgroundPlanes(manifests, edges, {}, POOLS).F158.coefficients, TRUTH, 1e-3);
    });

    it('seam offsets are taken out before the fit', () => {
        const { manifests, edges } = mosaic(
            (name, _c, _r, plane) => plane + (name === 'a' ? 0.5 : 0),
        );
        const { F158 } = backgroundPlanes(manifests, edges, { a: 0.5 }, POOLS);
        expectPlane(F158.coefficients, TRUTH, 1e-6);
    });

    it("the plane's residual median over its kept samples is 0", () => {
        // Each bin ±δ, +δ in 7 of 10: least squares lands c0 near 1 + 0.4 δ, the residual median at 1 + δ. Nothing
        // is clipped (residuals +0.6 δ and −1.4 δ, MAD 0.6 δ), so the kept samples are all of them.
        const delta = 0.01;
        const { manifests, edges } = mosaic((name, col, row, plane) => {
            const block =
                Math.floor(col / BIN) * 73 + Math.floor(row / BIN) * 151 + name.charCodeAt(0) * 29;
            return plane + (block % 10 < 7 ? delta : -delta);
        });
        const [c0] = backgroundPlanes(manifests, edges, {}, POOLS).F158.coefficients;
        expect(Math.abs(c0 - (1 + delta))).toBeLessThan(0.2 * delta);
    });

    it('a filter with under three non-collinear samples gets no plane', () => {
        // One coadd whose only finite bins are the first column of its xLow strip: one line on the sky.
        const { manifests } = mosaic();
        const width = FULL / BIN;
        const data = new Float32Array(width * 8).fill(NaN);
        data.fill(1, 0, width);
        expect(
            backgroundPlanes([manifests[0]], { a: { width, height: 8, data } }, {}, POOLS),
        ).toEqual({});
    });
});
