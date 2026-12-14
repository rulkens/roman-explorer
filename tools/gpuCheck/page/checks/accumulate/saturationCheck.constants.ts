import { MASK_FILLED, MASK_SATURATED } from '@roman-explorer/data/utils/source/source.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { SaturationCase } from '../../../@types/SaturationCase';
import { CHECK_DISPLAY } from '../../../gpuCheck.constants';

const layer = (filter: string, group: number) => ({ ...CHECK_DISPLAY.layers[0], filter, group });
/** Three primary groups, linear 0 to 1, add, at gain 1. A core whitens by min(sat, 1) × smoothstep(0.8, 0.95, its
 * finished luma), so each case sets how near white the pixel already is. */
export const SATURATION_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: [layer('F213', 0), layer('F158', 1), layer('F062', 2)],
    groupWeights: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
    ],
    combine: 'add',
};
const four = (v: number) => Array<number>(4).fill(v);
const WHITE: Vec3 = [1, 1, 1];
/** A 4 × 4 chunk of 0.96 with texel (2, 2) +Infinity: CHECK_TEXEL samples it at texture point (1.25, 1.25). */
const FEATHER_TAPS = Array.from({ length: 16 }, (_, p) => (p === 10 ? Infinity : 0.96));
export const SATURATION_CASES: SaturationCase[] = [
    // A 2 × 2 chunk samples at its four taps' centre, √½ px from each: within SAT_FULL_PX, so sat 1. Red reads the
    // +Infinity taps as white: (1, 0.96, 0.96), luma 0.9685 past the gate's 0.95.
    { name: 'sat-infinity-white', taps: four(Infinity), rest: 0.96, expected: WHITE },
    {
        name: 'sat-mask-bit-white',
        taps: four(0.96),
        mask: four(MASK_SATURATED),
        rest: 0.96,
        expected: WHITE,
    },
    // A filled dropout is ordinary sky, however near white.
    {
        name: 'sat-filled-ordinary',
        taps: four(0.96),
        mask: four(MASK_FILLED),
        rest: 0.96,
        expected: [0.96, 0.96, 0.96],
    },
    // Saturated, but (0.9, 0.3, 0.3) has luma 0.42756, far under the gate: it keeps its colour, no white disc.
    {
        name: 'sat-far-from-white-keeps-colour',
        taps: four(0.9),
        mask: four(MASK_SATURATED),
        rest: 0.3,
        expected: [0.9, 0.3, 0.3],
    },
    // Luma 0.875, half way up the gate: smoothstep 0.5, so half way to white, 0.9375.
    {
        name: 'sat-gate-half-way',
        taps: four(0.875),
        mask: four(MASK_SATURATED),
        rest: 0.875,
        expected: [0.9375, 0.9375, 0.9375],
    },
    // The saturated tap is 0.75√2 = 1.06066 px away: t = (1.06066 − √½) / (1.5 − √½) = 0.44590, sat = 1 − t²(3 − 2t)
    // = 0.58083. Its bilinear weight 0.0625 reads as white: red n 0.96 · 0.9375 + 0.0625 = 0.9625, so (0.9625, 0.96,
    // 0.96), luma 0.9605 past the gate, then 0.58083 of the way to white. A stepped edge (sat 0 or 1) fails it.
    { name: 'sat-feather', taps: FEATHER_TAPS, rest: 0.96, expected: [0.98428, 0.98323, 0.98323] },
];

/** The halo case: a 4 × 4 px saturated core of a strong red, its own hue, in CHROMA_VIEW's flat field. Far from
 * white, the gate leaves the core its own pixel; the halo around it is what the case pins. */
export const CORE_HALF_PX = 2;
export const CORE_RGB = [2, 0.2, 0.1];

/**
 * satSeamCheck: chunks A and B side by side, 2 × 6 px interiors in a 1 px gutter (4 × 8 textures), all 1.0. Sky
 * column c is A's texture column c + 1 and B's c − 1; they meet at sky x 1.5, A's p 2.5 and B's p 0.5. Saturated:
 * sky (2, row 3), in A's gutter and B's interior; sky (0, row 5), A's interior, past B's gutter.
 */
export const SEAM_CHUNK_SIZE: Vec2 = [4, 8];
export const SEAM_MASK_A: Vec2[] = [
    [3, 3],
    [1, 5],
];
export const SEAM_MASK_B: Vec2[] = [[1, 3]];
/** uv y of the two samples: p 2 (row 2, the gutter tap 1.118 px away) and p 5 (row 5, the far tap 1.5 px away). */
export const SEAM_HEIGHTS = [0.25, 0.75];
/** sat 1 − smoothstep(√½, 1.5, √(0.5² + 1²)) at row 2; 0 at row 5, where a 2 px feather gave A 0.333 and B 0. */
export const SEAM_EXPECTED = [0.47262, 0];
export const SEAM_TOLERANCE = 1e-4;
