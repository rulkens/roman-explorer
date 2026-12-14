import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import { monotoneTangents } from '../../../../../packages/explorer/src/utils/display/monotoneTangents';
import type { FinishCase } from '../../../@types/FinishCase';
import { CHECK_DISPLAY } from '../../../gpuCheck.constants';

/** finishCheck: the resolve and output pass over a cleared composite texel (add, linear, gain 1, opacity 1,
 * luminance 0) into rgba32float, so the comparison is in resolved sRGB. With every finishing step absent it must equal
 * the output with no finishing step: the colour scaled by 1 / max(1, peak), clamped, sRGB-encoded. Grey cases: OKLab
 * L of linear grey g is g^(1/3). */
const FINISH_DISPLAY: MosaicDisplay = { ...CHECK_DISPLAY, combine: 'add' };
const FINISH_CURVE = [0, 0.35, 0.6, 0.8, 1];
/** In range, grey, over range ((2, 1, 0.5) -> (1, 0.5, 0.25)), one channel over and one alone, a negative channel,
 * black (OKLab's cube root of 0). */
const FINISH_IDENTITY_RGB: Vec3[] = [
    [0.5, 0.25, 0.125],
    [0.75, 0.75, 0.75],
    [2, 1, 0.5],
    [1.5, 0, 0],
    [0, 0.375, 0],
    [-0.25, 0.5, 1],
    [0, 0, 0],
];
const FINISH_IDENTITY_SRGB: Vec3[] = [
    [0.7354, 0.5371, 0.3886],
    [0.8808, 0.8808, 0.8808],
    [1, 0.7354, 0.5371],
    [1, 0, 0],
    [0, 0.6461, 0],
    [0, 0.7354, 1],
    [0, 0, 0],
];
export const FINISH_CASES: FinishCase[] = [
    ...FINISH_IDENTITY_RGB.map((rgb, k) => ({
        name: `finish-identity-${rgb.join('/')}`,
        rgb,
        display: FINISH_DISPLAY,
        expected: FINISH_IDENTITY_SRGB[k],
    })),
    // Gain runs before the clip: (2, 1, 0.5) · 0.5 = (1, 0.5, 0.25), not a clipped core dimmed.
    {
        name: 'finish-identity-gain-0.5',
        rgb: [2, 1, 0.5],
        display: { ...FINISH_DISPLAY, gain: 0.5 },
        expected: [1, 0.7354, 0.5371],
    },
    // OKLab L 0.6433, chroma 0: grey 0.6433^3 = 0.2662 linear, sRGB 0.5528.
    {
        name: 'finish-saturation-0',
        rgb: [0.5, 0.2, 0.1],
        display: { ...FINISH_DISPLAY, saturation: { saturation: 0, vibrance: 0 } },
        expected: [0.5528, 0.5528, 0.5528],
    },
    // Vibrance 0.5 lifts chroma by 1 + 0.5 · (1 − C / 0.33): (0.5, 0.25, 0.125) is L 0.6705, C 0.08101, so ×1.37725
    // (saturation 1.5 would be ×1.5). Back to linear (0.58097, 0.22669, 0.07191), sRGB (0.78636, 0.51344, 0.29730).
    {
        name: 'finish-vibrance-half',
        rgb: [0.5, 0.25, 0.125],
        display: { ...FINISH_DISPLAY, saturation: { saturation: 1, vibrance: 0.5 } },
        expected: [0.78636, 0.51344, 0.2973],
    },
    // Grey 0.125 is L 0.5, the middle knot: L 0.6, 0.216 linear, sRGB 0.5021.
    {
        name: 'finish-curve',
        rgb: [0.125, 0.125, 0.125],
        display: {
            ...FINISH_DISPLAY,
            tone: {
                contrast: 1,
                curve: FINISH_CURVE,
                tangents: monotoneTangents(FINISH_CURVE, 0.25),
            },
        },
        expected: [0.5021, 0.5021, 0.5021],
    },
    // Grey 0.244140625 is L 0.625, t ½ in segment 2 (tangents 0.9, 0.8; a segment is ¼ wide): L′ = ½ · 0.6 +
    // ⅛ · ¼ · 0.9 + ½ · 0.8 − ⅛ · ¼ · 0.8 = 0.703125, 0.347614 linear,
    // sRGB 0.62427 (0.63561 without the ¼).
    {
        name: 'finish-curve-between-knots',
        rgb: [0.244140625, 0.244140625, 0.244140625],
        display: {
            ...FINISH_DISPLAY,
            tone: {
                contrast: 1,
                curve: FINISH_CURVE,
                tangents: monotoneTangents(FINISH_CURVE, 0.25),
            },
        },
        expected: [0.62427, 0.62427, 0.62427],
    },
    // Grey 0.015625 is L 0.25: 0.5 · (0.25 / 0.5)^2 = 0.125, 0.001953 linear, sRGB 12.92 · 0.001953 = 0.02523.
    {
        name: 'finish-contrast-2',
        rgb: [0.015625, 0.015625, 0.015625],
        display: { ...FINISH_DISPLAY, tone: { ...CHECK_DISPLAY.tone, contrast: 2 } },
        expected: [0.02523, 0.02523, 0.02523],
    },
    // Above the pivot: grey 0.421875 is L 0.75, 1 − 0.5 · (0.25 / 0.5)^2 = 0.875, 0.669922 linear, sRGB 0.83782.
    {
        name: 'finish-contrast-2-above-pivot',
        rgb: [0.421875, 0.421875, 0.421875],
        display: { ...FINISH_DISPLAY, tone: { ...CHECK_DISPLAY.tone, contrast: 2 } },
        expected: [0.83782, 0.83782, 0.83782],
    },
];
/** Resolved sRGB; the hand values carry four significant digits. */
export const FINISH_TOLERANCE = 1e-3;
