/**
 * Runs in the page (imported through Vite by gpuCheck.ts): what the colour noise blur costs a drawn frame. A whole
 * frame (`frameRig`: encodeFrame, the chroma passes, the fill, the output pass) at 3456 × 2000 device px, at fov 0.5°
 * and zoomed in to 0.05°, timed by timestamp-query over FRAME_COST_FRAMES frames with the step on and off; reports
 * each median and the difference.
 * Report-only: it never fails on the number, and a device without timestamp-query is a SKIP.
 */
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_DRAW, CHECK_OUTPUT_FORMAT, NOISE_DRAW } from '../../../gpuCheck.constants';
import { checkPipelines } from '../../harness/checkPipelines';
import { frameRig } from '../../harness/cost/frameRig';
import { timeFrame } from '../../harness/cost/timeFrame';
import {
    FRAME_COST_CHROMA,
    FRAME_COST_CHUNK_PX,
    FRAME_COST_DISPLAY,
    FRAME_COST_FRAMES,
    FRAME_COST_VIEW,
    FRAME_COST_WARMUP,
    FRAME_COST_ZOOMED_VIEW,
} from './frameCostCheck.constants';

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

export async function frameCostCheck(): Promise<GpuCheckResult[]> {
    const name = 'frame-cost';
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter?.features.has('timestamp-query'))
        return [{ name, pass: true, skipped: true, detail: 'the adapter has no timestamp-query' }];
    const device = await adapter.requestDevice({ requiredFeatures: ['timestamp-query'] });
    device.pushErrorScope('validation');
    const pipelines = checkPipelines(device, CHECK_OUTPUT_FORMAT);
    /** A varied chunk, so the 9 value and 9 mask loads read distinct texels. */
    const values = Array.from(
        { length: FRAME_COST_CHUNK_PX ** 2 },
        (_, p) => 0.2 + 0.5 * (((p % 97) * 7 + (Math.floor(p / 97) % 89)) / 700),
    );
    const members = FRAME_COST_DISPLAY.layers.map(({ filter }) => ({
        values,
        draw: { ...NOISE_DRAW, ...CHECK_DRAW, filter },
    }));
    const medianMs = async (view: typeof FRAME_COST_VIEW, chroma: typeof FRAME_COST_CHROMA) => {
        const shown = { ...FRAME_COST_DISPLAY, chroma };
        const encode = frameRig(device, pipelines, shown, view, members);
        const ms: number[] = [];
        for (let k = 0; k < FRAME_COST_WARMUP + FRAME_COST_FRAMES; k++) {
            const t = await timeFrame(device, encode);
            if (k >= FRAME_COST_WARMUP) ms.push(t);
        }
        return median(ms);
    };
    const results: GpuCheckResult[] = [];
    for (const view of [FRAME_COST_VIEW, FRAME_COST_ZOOMED_VIEW]) {
        const on = await medianMs(view, FRAME_COST_CHROMA);
        const off = await medianMs(view, { radius: 0, fade: 0 });
        const error = await device.popErrorScope();
        device.pushErrorScope('validation');
        results.push({
            name: view === FRAME_COST_VIEW ? name : `${name}-fov${view.fovDeg}`,
            pass: !error,
            detail: error
                ? error.message
                : `3456 x 2000 at fov ${view.fovDeg}, median of ${FRAME_COST_FRAMES}: chroma on ${on.toFixed(3)} ms, off ${off.toFixed(3)} ms, difference ${(on - off).toFixed(3)} ms (report-only; spec estimate +0.5 to 1 ms)`,
        });
    }
    await device.popErrorScope();
    return results;
}
