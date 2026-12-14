import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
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
    chroma: { fade: 3 },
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
        display: { ...CHROMA_DISPLAY, chroma: { fade: 0 } },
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
