import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { AnchorLayer } from '../../../../../packages/explorer/src/@types/mosaic/AnchorLayer';
import type { LayerParams } from '../../../../../packages/explorer/src/@types/overlay/LayerParams';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import { CHECK_DISPLAY } from '../../../gpuCheck.constants';

/** balanceCheck: one filter per colour group, blue, green and red primaries (mean W 1/3 each, so the resolve's rgb is
 * each group's stretch), asinh black 0 white 2, add, noise softening at 2σ. MJy/sr: each filter's low percentile (its
 * layer's sky), median and high percentile; σ is a different share of each spread (D10's tint case). */
export const BALANCE_ANCHORS: AnchorLayer[] = [
    { filter: 'F062', group: 0, sky: 0.12, low: 0.1, high: 0.5, stretchSigma: 0.025 },
    { filter: 'F158', group: 1, sky: 0.33, low: 0.3, high: 1.3, stretchSigma: 0.015 },
    { filter: 'F213', group: 2, sky: 0.56, low: 0.5, high: 2.5, stretchSigma: 0.02 },
];
const LAYER: LayerParams = { ...CHECK_DISPLAY.layers[0], gain: 1, measured: true };
/** The layers as mosaicDisplay draws the anchors' filters with no override: sky = low, spread = high − low, σ =
 * stretchSigma · spread. Group order, so groupOnce's group k is layer k. */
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
    stretch: { curve: 'asinh', black: 0, white: 2, softness: 1, soften: 'noise', noiseSigmas: 2 },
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

/** Blue and red only: no group carries green, so both anchors' green is 0 and the channel must stay as it is. */
export const TWO_HUE_DISPLAY: MosaicDisplay = {
    ...BALANCE_DISPLAY,
    layers: [BALANCE_DISPLAY.layers[0], { ...BALANCE_DISPLAY.layers[2], group: 1 }],
    groupWeights: [
        [0, 0, 1],
        [1, 0, 0],
    ],
    balance: [BALANCE_ANCHORS[0], { ...BALANCE_ANCHORS[2], group: 1 }],
};
