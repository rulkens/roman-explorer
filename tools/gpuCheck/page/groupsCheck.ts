/**
 * Runs in the page (imported through Vite by gpuCheck.ts): two filters of one colour group drawn by the real
 * accumulate shader into the group target, composited by the real composite shader; the pair read back. The group
 * stretches the mean of its members with data, so a missing member never darkens it.
 */
import { initGpu } from '../../../packages/explorer/src/services/gpu/initGpu';
import type { CompositeTexel } from '../@types/CompositeTexel';
import type { GpuCheckResult } from '../@types/GpuCheckResult';
import {
    GROUPS_CASES,
    GROUPS_DISPLAY,
    HALF_FLOAT_TOLERANCE,
    NOISE_DRAW,
} from '../gpuCheck.constants';
import { groupOnce } from './groupOnce';

/** Each case's composite rgb against its hand value, alpha mean(W) = 1, softness 0.1 · mean(W). */
export async function groupsCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const ran: CompositeTexel[] = [];
    for (const { values } of GROUPS_CASES) {
        const members = values.map((v, k) => ({
            values: [v, v, v, v],
            draw: { ...NOISE_DRAW, filter: GROUPS_DISPLAY.layers[k].filter },
        }));
        ran.push(await groupOnce(device, { display: GROUPS_DISPLAY, members }));
    }
    const error = await device.popErrorScope();
    const softness = GROUPS_DISPLAY.stretch.softness;
    return GROUPS_CASES.map(({ name, expected }, k) => {
        if (error) return { name, pass: false, detail: error.message };
        const { rgba, softness: soft } = ran[k];
        const off = Math.max(...rgba.slice(0, 3).map((c) => Math.abs(c - expected)));
        return {
            name,
            pass:
                off <= HALF_FLOAT_TOLERANCE &&
                Math.abs(rgba[3] - 1) <= HALF_FLOAT_TOLERANCE &&
                Math.abs(soft - softness) <= HALF_FLOAT_TOLERANCE,
            detail: `rgba (${rgba.join(', ')}), softness ${soft}; expected rgb ${expected}, alpha 1, softness ${softness} ±${HALF_FLOAT_TOLERANCE}`,
        };
    });
}
