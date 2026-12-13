import { describe, expect, it } from 'vitest';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { previewMesh } from '../../src/services/mosaicOverlay/utils/previewMesh';

const corners: Vec2[] = [
    [141.0, 26.5],
    [141.0, 26.6],
    [140.9, 26.6],
    [140.9, 26.5],
];
const [c0, c1, c2, c3] = corners.map(([ra, dec]) => toUnitVector(ra, dec));
const vertex = (m: ReturnType<typeof previewMesh>, n: number) =>
    [0, 1, 2].map((c) => m.anchor[c] + m.offsets[n * 3 + c]);
const toward = (from: number[], a: number[], b: number[], s: number, t: number) => {
    // Hand form: a 0.1 deg cell is flat to ~1e-8, so 2 % along each edge is c0 + s (c3 - c0) + t (c1 - c0), renormalised.
    const p = from.map((v, c) => v + s * (a[c] - v) + t * (b[c] - v));
    const n = Math.hypot(...p);
    return p.map((v) => v / n);
};

describe('previewMesh', () => {
    it('spans the core: corner vertices sit 2 % in from the cell corners along both edges', () => {
        const mesh = previewMesh(corners, 0.02, 8);
        // Corners 0, 1, 2, 3 sit at (s, t) = (0,0), (0,1), (1,1), (1,0); the lattice runs s along a row, t down rows.
        toward(c0, c3, c1, 0.02, 0.02).forEach((v, c) =>
            expect(vertex(mesh, 0)[c]).toBeCloseTo(v, 6),
        );
        toward(c0, c3, c1, 0.98, 0.02).forEach((v, c) =>
            expect(vertex(mesh, 8)[c]).toBeCloseTo(v, 6),
        );
        toward(c2, c1, c3, 0.02, 0.02).forEach((v, c) =>
            expect(vertex(mesh, 80)[c]).toBeCloseTo(v, 6),
        );
        expect(Array.from(mesh.uv.slice(0, 2)).map((v) => +v.toFixed(6))).toEqual([0.02, 0.02]);
        expect(Array.from(mesh.uv.slice(160, 162)).map((v) => +v.toFixed(6))).toEqual([0.98, 0.98]);
    });

    it('every vertex is a unit vector', () => {
        const mesh = previewMesh(corners, 0.02, 8);
        for (let n = 0; n < 81; n++) expect(Math.hypot(...vertex(mesh, n))).toBeCloseTo(1, 7);
    });
});
