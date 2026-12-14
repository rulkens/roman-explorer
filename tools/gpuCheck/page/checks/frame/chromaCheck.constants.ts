import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../../../packages/explorer/src/@types/overlay/OverlayView';
import type { ChromaCase } from '../../../@types/ChromaCase';
import { CHECK_DISPLAY } from '../../../gpuCheck.constants';

/** σ at both levels, so the drawn level (NOISE_DRAW's 1) reads it. */
const layer = (filter: string, group: number, sigmas: number[]) => ({
    ...CHECK_DISPLAY.layers[0],
    filter,
    group,
    sigmas,
});
/** Three primary groups, linear 0 to 1, add, the fade step off. R and G sit at SNR 10 (n 0.6, σ 0.06), B at SNR 1.5
 * (n 0.3, σ 0.2): with fade 3, smoothstep(0, 3, 1.5) = 0.5 keeps half the chroma about luma 0.57834. */
const CHROMA_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: [
        layer('F213', 0, [0.06, 0.06]),
        layer('F158', 1, [0.06, 0.06]),
        layer('F062', 2, [0.2, 0.2]),
    ],
    groupWeights: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
    ],
    stretch: { ...CHECK_DISPLAY.stretch, curve: 'linear', black: 0, white: 1 },
    combine: 'add',
    chroma: { radius: 0, fade: 3 },
};
const VALUES = [0.6, 0.6, 0.3];
export const CHROMA_CASES: ChromaCase[] = [
    {
        name: 'chroma-fade-weakest-group',
        display: CHROMA_DISPLAY,
        values: VALUES,
        expected: [0.58917, 0.58917, 0.43917],
    },
    {
        name: 'chroma-fade-off-identity',
        display: { ...CHROMA_DISPLAY, chroma: { radius: 0, fade: 0 } },
        values: VALUES,
        expected: [0.6, 0.6, 0.3],
    },
    {
        // B without σ claims the SNR cap, so the weakest group is at SNR 10: no fade.
        name: 'chroma-fade-no-sigma',
        display: {
            ...CHROMA_DISPLAY,
            layers: [...CHROMA_DISPLAY.layers.slice(0, 2), layer('F062', 2, [])],
        },
        values: VALUES,
        expected: [0.6, 0.6, 0.3],
    },
];

/** The chroma blur's cases: a 64 × 32 screen of about 1″ pixels, so radius 3″ is σ_s ≈ 3 px: factor 2, σ 1.5. */
export const CHROMA_VIEW: OverlayView = {
    centre: [0, 0],
    fovDeg: 64 / 3600,
    rotationDeg: 0,
    size: [64, 32],
    dpr: 1,
};
export const CHROMA_FIELD_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    chroma: { radius: 3, fade: 0 },
};
export const FLAT_RGB = [0.5, 0.3, 0.1];
/** The hole is the screen square within 6 px of the centre. */
export const CHROMA_HOLE_HALF_PX = 6;
/** Luma and colour through half-float chroma targets, read back as sRGB and decoded. */
export const CHROMA_TOLERANCE = 1e-3;
/** A 6 px vertical band where only the red group has data: a third of the mix's colour weight. */
export const SLIVER_HALF_PX = 3;
export const SLIVER_RGBA = [0.6, 0, 0, 1 / 3];
/** The band's hue comes from the fill's coarse, bilinear blur of a flat field: half-float slack. */
export const SLIVER_CHROMA_TOLERANCE = 2e-2;
/** Below COVERAGE_LOW everywhere: no pixel is confident, so nothing lends a hue. */
export const PARTIAL_COVERAGE = 0.4;
/** Above COVERAGE_FULL but below 1: still the identity. */
export const NEAR_FULL_COVERAGE = 0.995;
