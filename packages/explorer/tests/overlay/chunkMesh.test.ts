import { describe, expect, it } from 'vitest';
import type { TanWcs } from '@roman-explorer/data/@types/levels/TanWcs';
import { tanPixelToSky } from '@roman-explorer/data/utils/geometry/tanPixelToSky';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { chunkMesh } from '../../src/services/mosaicOverlay/utils/chunkMesh';

const wcs: TanWcs = { crval: [141.18, 26.75], crpix: [2399.5, 2399.5], cd: [-3e-5, 0, 0, 3e-5] };
const vertex = (m: ReturnType<typeof chunkMesh>, n: number) =>
    [0, 1, 2].map((c) => m.anchor[c] + m.offsets[n * 3 + c]);

describe('chunkMesh', () => {
    it('offsets plus anchor are unit vectors and the corners match tanPixelToSky', () => {
        const mesh = chunkMesh(wcs, { fileSetName: 'a', level: 5, cx: 0, cy: 0 }, 600, 4800, 8);
        for (let n = 0; n < 81; n++) expect(Math.hypot(...vertex(mesh, n))).toBeCloseTo(1, 7);
        const first = toUnitVector(...tanPixelToSky(wcs, [-0.5, -0.5]));
        const last = toUnitVector(...tanPixelToSky(wcs, [150 * 32 - 0.5, 150 * 32 - 0.5]));
        first.forEach((v, c) => expect(vertex(mesh, 0)[c]).toBeCloseTo(v, 7));
        last.forEach((v, c) => expect(vertex(mesh, 80)[c]).toBeCloseTo(v, 7));
        expect(Array.from(mesh.uv.slice(0, 2))).toEqual([0, 0]);
        expect(Array.from(mesh.uv.slice(160, 162))).toEqual([1, 1]);
        expect(mesh.indices.length).toBe(8 * 8 * 6);
    });

    it('a level-0 chunk starts at its core pixel', () => {
        const mesh = chunkMesh(wcs, { fileSetName: 'a', level: 0, cx: 3, cy: 1 }, 600, 4800, 8);
        const expected = toUnitVector(...tanPixelToSky(wcs, [3 * 600 - 0.5, 600 - 0.5]));
        expected.forEach((v, c) => expect(vertex(mesh, 0)[c]).toBeCloseTo(v, 7));
    });
});
