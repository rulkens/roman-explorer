import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { AnchorLayer } from '../../../../../packages/explorer/src/@types/mosaic/display/AnchorLayer';
import type { LayerParams } from '../../../../../packages/explorer/src/@types/overlay/LayerParams';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import { CHECK_DISPLAY } from '../../../gpuCheck.constants';

/** balanceCheck: one filter per colour group, blue, green and red primaries (mean W 1/3 each, so the resolve's rgb is
 * each group's stretch), asinh black 0 white 2, add, noise softening at 2σ. MJy/sr: each filter's low percentile (its
 * layer's sky), median and high percentile; σ is a different share of each spread (D10's tint case). A median is
 * the f16 its chunk holds, so the pixel drawn at it is the anchor exactly. */
export const BALANCE_ANCHORS: AnchorLayer[] = [
    { group: 0, luminance: 0, p50: Math.f16round(0.12), low: 0.1, spread: 0.4, sigma: 0.01 },
    { group: 1, luminance: 0, p50: Math.f16round(0.33), low: 0.3, spread: 1, sigma: 0.015 },
    { group: 2, luminance: 0, p50: Math.f16round(0.56), low: 0.5, spread: 2, sigma: 0.04 },
];
const LAYER: LayerParams = { ...CHECK_DISPLAY.layers[0], gain: 1, measured: true };
/** The layers as mosaicDisplay draws the anchors' filters with no override: sky = low, spread = high − low. */
export const BALANCE_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: [
        { ...LAYER, filter: 'F062', group: 0, sky: 0.1, spread: 0.4, sigmas: [0.01] },
        { ...LAYER, filter: 'F158', group: 1, sky: 0.3, spread: 1, sigmas: [0.015] },
        { ...LAYER, filter: 'F213', group: 2, sky: 0.5, spread: 2, sigmas: [0.04] },
    ],
    groupWeights: [
        [0, 0, 1],
        [0, 1, 0],
        [1, 0, 0],
    ],
    stretch: {
        curve: 'asinh',
        exposure: 0,
        black: 0,
        white: 2,
        softness: 1,
        soften: 'noise',
        noiseSigmas: 2,
    },
    combine: 'add',
    balance: BALANCE_ANCHORS,
};
/** At the medians n is 0.05, 0.03, 0.03 (blue, green, red) and the softness 0.05, 0.03, 0.04, so the sky anchor is
 * rgb (asinh(0.75) / asinh(50), asinh(1) / asinh(66.67), asinh(1) / asinh(40)), bluish; its Rec. 709 luma 0.175351.
 * At the high percentiles n = 1: rgb (asinh(25) / asinh(50), asinh(33.33) / asinh(66.67), asinh(20) / asinh(40)),
 * luma 0.855309. */
export const BALANCE_SKY_RGB: Vec3 = [0.150512, 0.180133, 0.201127];
export const BALANCE_SKY_LUMA = 0.175351;
export const BALANCE_WHITE_LUMA = 0.855309;
/** One stop of exposure doubles every n at the medians: rgb (asinh(1.5) / asinh(50), asinh(2) / asinh(66.67),
 * asinh(2) / asinh(40)), luma 0.289958. Anchors left at 0 stops would draw the sky (0.2813, 0.2906, 0.3115), bluish. */
export const EXPOSURE_DISPLAY: MosaicDisplay = {
    ...BALANCE_DISPLAY,
    stretch: { ...BALANCE_DISPLAY.stretch, exposure: 1 },
};
export const EXPOSURE_SKY_LUMA = 0.289958;

/** Every layer's sky at its f16, so a pixel drawn there is n = 0 exactly and stretches to 0 in every channel: balance
 * must leave it at 0 (black to black), where the two-point line through the anchors would lift it. */
export const BLACK_DISPLAY: MosaicDisplay = {
    ...BALANCE_DISPLAY,
    layers: BALANCE_DISPLAY.layers.map((layer) => ({ ...layer, sky: Math.f16round(layer.sky) })),
};
/** The same with red's median at its low percentile, so red's sky anchor stretches to 0: that channel runs (0, 0) to
 * its white anchor, and black still stays black. */
export const NO_SKY_DISPLAY: MosaicDisplay = {
    ...BLACK_DISPLAY,
    balance: BALANCE_ANCHORS.map((a, k) => (k === 2 ? { ...a, p50: a.low } : a)),
};
/** Just under and over each median, as a share of it: one or two f16 steps, either side of balance's kink at the sky
 * anchor. */
export const KINK_STEP = 2 ** -10;
/** The pixel under and the one over the median differ by their draws' f16 steps times each channel's slope there,
 * 2.3e-3 measured; a jump at the kink would add the gap between the two lines on top. */
export const KINK_TOLERANCE = 5e-3;

/** Blue and red only: no group carries green, so each gets green at its fed channels' mean (balanceWeights of the
 * pair) and the sky must still come out neutral. */
export const TWO_HUE_DISPLAY: MosaicDisplay = {
    ...BALANCE_DISPLAY,
    layers: [BALANCE_DISPLAY.layers[0], { ...BALANCE_DISPLAY.layers[2], group: 1 }],
    groupWeights: [
        [0, 0.5, 1],
        [1, 0.5, 0],
    ],
    balance: [BALANCE_ANCHORS[0], { ...BALANCE_ANCHORS[2], group: 1 }],
};

/** The anchor pass's other branches: blue is a two-filter group (F087: n 0.0833, softness 0.08, so its group mean
 * differs from either member), combine Lupton, and F146 in the green group with luminance weight 1, amount 1.
 * Luminance sets the luma to F146's own stretch, n 0.04 at softness 0.04: asinh(1) / asinh(50) = 0.191384. A wrong group mean in the anchor pass
 * changes the sky anchor's hue, so the pixel at every median would no longer come out neutral. */
export const MIXED_ANCHORS: AnchorLayer[] = [
    BALANCE_ANCHORS[0],
    { group: 0, luminance: 0, p50: Math.f16round(0.25), low: 0.2, spread: 0.6, sigma: 0.024 },
    ...BALANCE_ANCHORS.slice(1),
    { group: 1, luminance: 1, p50: Math.f16round(0.24), low: 0.2, spread: 1, sigma: 0.02 },
];
export const MIXED_DISPLAY: MosaicDisplay = {
    ...BALANCE_DISPLAY,
    layers: [
        BALANCE_DISPLAY.layers[0],
        { ...LAYER, filter: 'F087', group: 0, sky: 0.2, spread: 0.6, sigmas: [0.024] },
        ...BALANCE_DISPLAY.layers.slice(1),
        { ...LAYER, filter: 'F146', group: 1, luminance: 1, sky: 0.2, spread: 1, sigmas: [0.02] },
    ],
    combine: 'lupton',
    luminance: 1,
    balance: MIXED_ANCHORS,
};
export const MIXED_SKY_LUMA = 0.191384;
