/**
 * Runs in the page (imported through Vite by gpuCheck.ts): balance through the overlay's own frame (`groupOnce` runs
 * `encodeFrame`: the anchor pass, the main view's passes, the resolve's balance), read at the resolve's display-linear
 * target. Noise softening at a different σ per filter tints the sky, so a pixel at every filter's anchor coming out
 * neutral at the anchor's hand-computed luma shows the anchor pass and the pixel path agree.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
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
    BLACK_DISPLAY,
    EXPOSURE_DISPLAY,
    EXPOSURE_SKY_LUMA,
    KINK_STEP,
    KINK_TOLERANCE,
    MIXED_ANCHORS,
    MIXED_DISPLAY,
    MIXED_SKY_LUMA,
    NO_SKY_DISPLAY,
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
        const groups = shown.groupWeights.map((_, g) =>
            shown.layers.flatMap((layer, k) => (layer.group === g ? [member(k)] : [])),
        );
        return (await groupOnce(device, pipelines, shown, groups)).linear;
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
    const exposed = await resolved(EXPOSURE_DISPLAY, skies);
    const mixed = await resolved(
        MIXED_DISPLAY,
        MIXED_ANCHORS.map((a) => a.p50),
    );
    const black = await resolved(
        BLACK_DISPLAY,
        BLACK_DISPLAY.layers.map((layer) => layer.sky),
    );
    const noSky = await resolved(
        NO_SKY_DISPLAY,
        NO_SKY_DISPLAY.layers.map((layer) => layer.sky),
    );
    /** Every filter one or two f16 steps off its median, each side of balance's kink at the sky anchor. */
    const nearSky = (step: number) =>
        resolved(
            BALANCE_DISPLAY,
            skies.map((p50) => Math.f16round(p50 * (1 + step))),
        );
    const under = await nearSky(-KINK_STEP);
    const over = await nearSky(KINK_STEP);
    const error = await device.popErrorScope();

    /** Off neutral grey at `luma`: the channels' spread and their mean's distance from it. */
    const offNeutral = ([r, g, b]: number[], luma: number) =>
        Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs((r + g + b) / 3 - luma));
    const results = [
        ['balance-sky-neutral', sky, offNeutral(sky, BALANCE_SKY_LUMA), HALF_FLOAT_TOLERANCE],
        [
            'balance-white-neutral',
            white,
            offNeutral(white, BALANCE_WHITE_LUMA),
            HALF_FLOAT_TOLERANCE,
        ],
        [
            'balance-sky-neutral-exposure',
            exposed,
            offNeutral(exposed, EXPOSURE_SKY_LUMA),
            HALF_FLOAT_TOLERANCE,
        ],
        [
            'balance-sky-neutral-mixed',
            mixed,
            offNeutral(mixed, MIXED_SKY_LUMA),
            HALF_FLOAT_TOLERANCE,
        ],
        // A bicolour sky as neutral as a three-hue one; a NaN fails every comparison, so it counts as off by Infinity.
        [
            'balance-two-hues-bicolour',
            twoHues,
            twoHues.every(Number.isFinite)
                ? Math.max(Math.abs(twoHues[0] - twoHues[1]), Math.abs(twoHues[1] - twoHues[2]))
                : Infinity,
            HALF_FLOAT_TOLERANCE,
        ],
        ['balance-black-to-black', black, Math.max(...black.map(Math.abs)), HALF_FLOAT_TOLERANCE],
        [
            'balance-black-to-black-no-sky',
            noSky,
            Math.max(...noSky.map(Math.abs)),
            HALF_FLOAT_TOLERANCE,
        ],
        [
            'balance-absent-identity',
            absent,
            Math.max(...absent.map((c, n) => Math.abs(c - BALANCE_SKY_RGB[n]))),
            HALF_FLOAT_TOLERANCE,
        ],
        [
            'balance-continuous-at-sky',
            over,
            Math.max(...over.map((c, n) => Math.abs(c - under[n]))),
            KINK_TOLERANCE,
        ],
    ] as const;
    return results.map(([name, rgb, worst, tolerance]) => ({
        name,
        pass: !error && worst <= tolerance,
        detail: error
            ? error.message
            : `display-linear rgb (${rgb.map((c) => c.toFixed(5)).join(', ')}), worst ${worst.toExponential(2)} (±${tolerance})`,
    }));
}
