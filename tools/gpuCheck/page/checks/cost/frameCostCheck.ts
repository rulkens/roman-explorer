/**
 * Runs in the page (imported through Vite by gpuCheck.ts): what the colour noise blur costs a drawn frame. A whole
 * frame (`frameRig`: encodeFrame, the chroma passes, the fill, the output pass) at 3456 × 2000 device px, at fov 0.5°
 * and zoomed in to 0.05°, timed by timestamp-query over FRAME_COST_FRAMES frames with the step on and off; reports
 * each median and the difference. Then `histogram-count-cost`: a read frame's extra, one poll's count pass (the
 * bins' clear and the staging copy sit outside any pass, so untimed) over the drawn fov 0.5° frame, chroma on.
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
    const countName = 'histogram-count-cost';
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter?.features.has('timestamp-query'))
        return [name, countName].map((skipped) => ({
            name: skipped,
            pass: true,
            skipped: true,
            detail: 'the adapter has no timestamp-query',
        }));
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
    const rigAt = (view: typeof FRAME_COST_VIEW, chroma: typeof FRAME_COST_CHROMA) =>
        frameRig(device, pipelines, { ...FRAME_COST_DISPLAY, chroma }, view, members);
    const medianMs = async (encode: (encoder: GPUCommandEncoder) => void) => {
        const ms: number[] = [];
        for (let k = 0; k < FRAME_COST_WARMUP + FRAME_COST_FRAMES; k++) {
            const t = await timeFrame(device, encode);
            if (k >= FRAME_COST_WARMUP) ms.push(t);
        }
        return median(ms);
    };
    const results: GpuCheckResult[] = [];
    for (const view of [FRAME_COST_VIEW, FRAME_COST_ZOOMED_VIEW]) {
        const on = await medianMs(rigAt(view, FRAME_COST_CHROMA).encode);
        const off = await medianMs(rigAt(view, { radius: 0, fade: 0 }).encode);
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
    const rig = rigAt(FRAME_COST_VIEW, FRAME_COST_CHROMA);
    const drawn = device.createCommandEncoder({ label: 'gpucheck-frame-cost-drawn' });
    rig.encode(drawn);
    device.queue.submit([drawn.finish()]);
    const count = await medianMs((encoder) => {
        encoder.clearBuffer(rig.readback.bins);
        rig.encodeCount(encoder);
    });
    const error = await device.popErrorScope();
    results.push({
        name: countName,
        pass: !error,
        detail: error
            ? error.message
            : `3456 x 2000 at fov ${FRAME_COST_VIEW.fovDeg}, chroma on, median of ${FRAME_COST_FRAMES}: one poll's count pass ${count.toFixed(3)} ms (report-only; a read frame's extra, at most every READBACK_INTERVAL_MS)`,
    });
    return results;
}
