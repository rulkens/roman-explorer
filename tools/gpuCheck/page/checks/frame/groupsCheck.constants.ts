import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { GroupsCase } from '../../../@types/GroupsCase';
import type { LuminanceCase } from '../../../@types/LuminanceCase';
import { CHECK_DISPLAY } from '../../../gpuCheck.constants';

/** groupsCheck: two filters of one colour (sky 0, spread 1, gain 1) drawn as level-1 chunks, asinh black 0 white 1
 * softness 0.1, add. The group stretches the members' mean: 0.2 and 0.6 give asinh(0.4 / 0.1) / asinh(1 / 0.1), not
 * the mean of their stretches (0.65630); a member with no data leaves the other's asinh(6) / asinh(10). */
export const GROUPS_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: ['F062', 'F106'].map((filter) => ({ ...CHECK_DISPLAY.layers[0], filter })),
    stretch: { curve: 'asinh', black: 0, white: 1, softness: 0.1, soften: 'fixed', noiseSigmas: 3 },
    combine: 'add',
};
export const GROUPS_CASES: GroupsCase[] = [
    { name: 'groups-mean-stretch', values: [0.2, 0.6], expected: Math.asinh(4) / Math.asinh(10) },
    { name: 'groups-missing-member', values: [NaN, 0.6], expected: Math.asinh(6) / Math.asinh(10) },
];

/** groupsCheck, Lupton (the default preset's path): the same group, combine lupton. The composite writes W · mean(n)
 * unstretched, 0.4, and softness 0.1 · mean(W); the resolve stretches the shared mean, asinh(4) / asinh(10) = 0.69865
 * linear, sRGB 0.85358. */
export const LUPTON_GROUPS_DISPLAY: MosaicDisplay = { ...GROUPS_DISPLAY, combine: 'lupton' };
export const LUPTON_GROUPS_CASE: GroupsCase = {
    name: 'groups-lupton',
    values: [0.2, 0.6],
    expected: 0.4,
    resolved: 0.85358,
};

/** groupsCheck, screen: two groups of one filter each, W 0.5 grey, linear 0 -> 1, resolved and output at gain 1,
 * opacity 1 into rgba32float. 0.6 and 0.4 screen to 1 - (1 - 0.3)(1 - 0.2) = 0.44 linear, sRGB 0.6944. With the 0.4
 * member NaN only the first group covers the pixel (alpha 0.5): 1 - exp(-(-ln 0.7) / 0.5) = 1 - 0.7^2 = 0.51, sRGB
 * 0.7419. */
export const SCREEN_DISPLAY: MosaicDisplay = {
    ...GROUPS_DISPLAY,
    layers: GROUPS_DISPLAY.layers.map((layer, group) => ({ ...layer, group })),
    groupWeights: [
        [0.5, 0.5, 0.5],
        [0.5, 0.5, 0.5],
    ],
    stretch: CHECK_DISPLAY.stretch,
    combine: 'screen',
};
export const SCREEN_CASES: GroupsCase[] = [
    { name: 'screen-two-groups', values: [0.6, 0.4], expected: 0.6944 },
    { name: 'screen-missing-group', values: [0.6, NaN], expected: 0.7419 },
];

/** groupsCheck, luminance: group 0 (filter A, grey W 0.5) at n 0.25 and group 1 (filter B, grey W 0.5) at n 0.5 with
 * luminance weight 1, linear 0 -> 1, add, resolved and output into rgba32float. The colour's luma is 0.375; amount 1
 * sets it to B's 0.5 (sRGB 0.7354), amount 0.5 to 0.4375 (0.6926); with B missing, no luminance lands and group A
 * alone draws 0.25 (0.5371). */
export const LUMINANCE_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: [
        { ...CHECK_DISPLAY.layers[0], filter: 'F062', group: 0 },
        { ...CHECK_DISPLAY.layers[0], filter: 'F146', group: 1, luminance: 1 },
    ],
    groupWeights: [
        [0.5, 0.5, 0.5],
        [0.5, 0.5, 0.5],
    ],
    stretch: { ...CHECK_DISPLAY.stretch, curve: 'linear', black: 0, white: 1 },
    combine: 'add',
};
export const LUMINANCE_CASES: LuminanceCase[] = [
    { name: 'luminance-weight-amount-1', values: [0.25, 0.5], amount: 1, expected: 0.7354 },
    { name: 'luminance-weight-amount-half', values: [0.25, 0.5], amount: 0.5, expected: 0.6926 },
    { name: 'luminance-weight-no-data', values: [0.25, NaN], amount: 1, expected: 0.5371 },
];
/** 'All mixed filters': A at n 0.2 weighs 1.6, B at n 0.6 weighs 0.4 (luminanceWeights' inverse variance), so the
 * luminance target holds their weighted mean, r / g = (1.6 · 0.2 + 0.4 · 0.6) / 2 = 0.28. */
export const LUMINANCE_MIX_DISPLAY: MosaicDisplay = {
    ...LUMINANCE_DISPLAY,
    layers: [
        { ...LUMINANCE_DISPLAY.layers[0], luminance: 1.6 },
        { ...LUMINANCE_DISPLAY.layers[1], luminance: 0.4 },
    ],
    luminance: 1,
};
export const LUMINANCE_MIX_CASE = {
    name: 'luminance-mix-weights',
    values: [0.2, 0.6],
    expected: 0.28,
};
