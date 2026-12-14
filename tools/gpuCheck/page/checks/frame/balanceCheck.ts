/**
 * Runs in the page (imported through Vite by gpuCheck.ts): balance through the overlay's own frame (`groupOnce` runs
 * `encodeFrame`: the anchor pass, the main view's passes, the resolve's balance), read at the resolve's display-linear
 * target. Noise softening at a different σ per filter tints the sky, so a pixel at every filter's anchor coming out
 * neutral at the anchor's hand-computed luma shows the anchor pass and the pixel path agree.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { LayerParams } from '../../../../../packages/explorer/src/@types/overlay/LayerParams';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_OUTPUT_FORMAT, HALF_FLOAT_TOLERANCE, NOISE_DRAW } from '../../../gpuCheck.constants';
import { checkPipelines } from '../../harness/checkPipelines';
import { groupOnce } from '../../harness/groupOnce';
import {
    BALANCE_ANCHORS,
    BALANCE_DISPLAY,
    BALANCE_SKY_LUMA,
    BALANCE_SKY_RGB,
    BALANCE_WHITE_LUMA,
    MIXED_ANCHORS,
    MIXED_DISPLAY,
    MIXED_SKY_LUMA,
    TWO_HUE_DISPLAY,
} from './balanceCheck.constants';

export async function balanceCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipelines = checkPipelines(device, CHECK_OUTPUT_FORMAT);
    /** The resolve's rgb with layer k drawn at `values[k]` everywhere, each in its group's pass. */
    const resolved = async (shown: MosaicDisplay, values: number[]) => {
        const member = (k: number) => ({
            values: Array<number>(4).fill(values[k]),
            draw: { ...NOISE_DRAW, filter: shown.layers[k].filter },
        });
        const of = (group: LayerParams['group']) =>
            shown.layers.flatMap((layer, k) => (layer.group === group ? [member(k)] : []));
        const groups = shown.groupWeights.map((_, g) => of(g));
        return (await groupOnce(device, pipelines, shown, groups, of('luminance'))).linear;
    };
    const skies = BALANCE_ANCHORS.map((a) => a.p50);
    const sky = await resolved(BALANCE_DISPLAY, skies);
    const white = await resolved(
        BALANCE_DISPLAY,
        BALANCE_ANCHORS.map((a) => a.low + a.spread),
    );
    const twoHues = await resolved(
        TWO_HUE_DISPLAY,
        [0, 2].map((k) => skies[k]),
    );
    const absent = await resolved({ ...BALANCE_DISPLAY, balance: null }, skies);
    const mixed = await resolved(
        MIXED_DISPLAY,
        MIXED_ANCHORS.map((a) => a.p50),
    );
    const error = await device.popErrorScope();

    /** Off neutral grey at `luma`: the channels' spread and their mean's distance from it. */
    const offNeutral = ([r, g, b]: number[], luma: number) =>
        Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs((r + g + b) / 3 - luma));
    const results = [
        ['balance-sky-neutral', sky, offNeutral(sky, BALANCE_SKY_LUMA)],
        ['balance-white-neutral', white, offNeutral(white, BALANCE_WHITE_LUMA)],
        ['balance-sky-neutral-mixed', mixed, offNeutral(mixed, MIXED_SKY_LUMA)],
        // No lift and no NaN: a NaN fails every comparison, so it is counted as off by Infinity.
        [
            'balance-two-hues-green-identity',
            twoHues,
            twoHues.every(Number.isFinite) ? Math.abs(twoHues[1]) : Infinity,
        ],
        [
            'balance-absent-identity',
            absent,
            Math.max(...absent.map((c, n) => Math.abs(c - BALANCE_SKY_RGB[n]))),
        ],
    ] as const;
    return results.map(([name, rgb, worst]) => ({
        name,
        pass: !error && worst <= HALF_FLOAT_TOLERANCE,
        detail: error
            ? error.message
            : `display-linear rgb (${rgb.map((c) => c.toFixed(5)).join(', ')}), worst ${worst.toExponential(2)} (±${HALF_FLOAT_TOLERANCE})`,
    }));
}
