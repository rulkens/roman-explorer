/**
 * Runs in the page (imported through Vite by gpuCheck.ts): filters drawn by the real accumulate shader into the group
 * target and composited by the real composite shader. A group stretches the mean of its members with data, so a
 * missing member never darkens it; under Lupton the composite writes the weighted mean unstretched and the resolve
 * stretches it. Screen sums −ln(1 − W·s) over groups and the real resolve takes 1 − exp(−Σ / a),
 * so a missing group never darkens the rest. Luminance: a hued layer's weighted sample, summed by its own group pass, sets
 * the resolved luma.
 */
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { CompositeTexel } from '../../../@types/CompositeTexel';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_OUTPUT_FORMAT, HALF_FLOAT_TOLERANCE, NOISE_DRAW } from '../../../gpuCheck.constants';
import {
    GROUPS_CASES,
    GROUPS_DISPLAY,
    LUMINANCE_CASES,
    LUMINANCE_DISPLAY,
    LUMINANCE_MIX_CASE,
    LUMINANCE_MIX_DISPLAY,
    LUPTON_GROUPS_CASE,
    LUPTON_GROUPS_DISPLAY,
    SCREEN_CASES,
    SCREEN_DISPLAY,
} from './groupsCheck.constants';
import { checkPipelines } from '../../harness/checkPipelines';
import { groupOnce } from '../../harness/groupOnce';

/** A chunk draw of `value` in `display`'s k-th layer's filter. */
const member = (display: MosaicDisplay, value: number, k: number) => ({
    values: [value, value, value, value],
    draw: { ...NOISE_DRAW, filter: display.layers[k].filter },
});

/** Groups: composite rgb, alpha mean(W) = 1, softness 0.1 · mean(W) (Lupton: and its resolved sRGB). Screen,
 * luminance: resolved sRGB. All against hand values. */
export async function groupsCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipelines = checkPipelines(device, CHECK_OUTPUT_FORMAT);
    const grouped: CompositeTexel[] = [];
    for (const { values } of GROUPS_CASES) {
        const members = values.map((v, k) => member(GROUPS_DISPLAY, v, k));
        grouped.push(await groupOnce(device, pipelines, GROUPS_DISPLAY, [members]));
    }
    const lupton = await groupOnce(device, pipelines, LUPTON_GROUPS_DISPLAY, [
        LUPTON_GROUPS_CASE.values.map((v, k) => member(LUPTON_GROUPS_DISPLAY, v, k)),
    ]);
    const screened: number[][] = [];
    for (const { values } of SCREEN_CASES) {
        const groups = values.map((v, k) => [member(SCREEN_DISPLAY, v, k)]);
        screened.push((await groupOnce(device, pipelines, SCREEN_DISPLAY, groups)).rgb);
    }
    const lit: number[][] = [];
    for (const { values, amount } of LUMINANCE_CASES) {
        const shown = { ...LUMINANCE_DISPLAY, luminance: amount };
        const groups = values.map((v, k) => [member(shown, v, k)]);
        lit.push((await groupOnce(device, pipelines, shown, groups)).rgb);
    }
    const mixed = (
        await groupOnce(
            device,
            pipelines,
            LUMINANCE_MIX_DISPLAY,
            LUMINANCE_MIX_CASE.values.map((v, k) => [member(LUMINANCE_MIX_DISPLAY, v, k)]),
        )
    ).luminance;
    const groupCases = [...GROUPS_CASES, LUPTON_GROUPS_CASE];
    const error = await device.popErrorScope();
    if (error)
        return [...groupCases, ...SCREEN_CASES, ...LUMINANCE_CASES, LUMINANCE_MIX_CASE].map(
            ({ name }) => ({
                name,
                pass: false,
                detail: error.message,
            }),
        );

    const off = (rgb: number[], expected: number) =>
        Math.max(...rgb.map((c) => Math.abs(c - expected)));
    const softness = GROUPS_DISPLAY.stretch.softness;
    return [
        ...[...grouped, lupton].map(({ rgba, softness: soft, rgb }, k) => {
            const { name, expected, resolved } = groupCases[k];
            const sRgb =
                resolved === undefined
                    ? ''
                    : `, resolved sRGB (${rgb.join(', ')}) expected ${resolved}`;
            return {
                name,
                pass:
                    off(rgba.slice(0, 3), expected) <= HALF_FLOAT_TOLERANCE &&
                    Math.abs(rgba[3] - 1) <= HALF_FLOAT_TOLERANCE &&
                    Math.abs(soft - softness) <= HALF_FLOAT_TOLERANCE &&
                    (resolved === undefined || off(rgb, resolved) <= HALF_FLOAT_TOLERANCE),
                detail: `rgba (${rgba.join(', ')}), softness ${soft}; expected rgb ${expected}, alpha 1, softness ${softness}${sRgb} ±${HALF_FLOAT_TOLERANCE}`,
            };
        }),
        ...SCREEN_CASES.map(({ name, expected }, k) => ({
            name,
            pass: off(screened[k], expected) <= HALF_FLOAT_TOLERANCE,
            detail: `resolved sRGB (${screened[k].join(', ')}), expected ${expected} ±${HALF_FLOAT_TOLERANCE}`,
        })),
        ...LUMINANCE_CASES.map(({ name, expected }, k) => ({
            name,
            pass: off(lit[k], expected) <= HALF_FLOAT_TOLERANCE,
            detail: `resolved sRGB (${lit[k].join(', ')}), expected ${expected} ±${HALF_FLOAT_TOLERANCE}`,
        })),
        {
            name: LUMINANCE_MIX_CASE.name,
            pass:
                Math.abs(mixed[0] / mixed[1] - LUMINANCE_MIX_CASE.expected) <= HALF_FLOAT_TOLERANCE,
            detail: `luminance target r ${mixed[0]}, g ${mixed[1]}: r / g ${mixed[0] / mixed[1]}, expected ${LUMINANCE_MIX_CASE.expected} ±${HALF_FLOAT_TOLERANCE}`,
        },
    ];
}
