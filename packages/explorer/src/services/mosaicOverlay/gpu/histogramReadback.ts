import type { OutputHistogram } from '../../../@types/overlay/histogram/OutputHistogram';
import { sameNumbers } from '../../../utils/seams/sameNumbers';
import { HISTOGRAM_WORDS, READBACK_INTERVAL_MS } from '../mosaicOverlay.constants';
import { outputHistogramOf } from '../utils/outputHistogramOf';

/**
 * The output pass's histogram on its way to the CPU. `clear` runs in every drawn frame; `poll` runs every tick
 * and reads a drawn frame's counts at most every READBACK_INTERVAL_MS through one staging buffer, skipping while
 * a map is pending, so the frame loop never waits. Emits only a histogram that differs from the last it emitted.
 */
export function createHistogramReadback(device: GPUDevice) {
    const size = HISTOGRAM_WORDS * Uint32Array.BYTES_PER_ELEMENT;
    const bins = device.createBuffer({
        label: 'output-histogram-bins',
        size,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST,
    });
    const staging = device.createBuffer({
        label: 'output-histogram-staging',
        size,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    const listeners = new Set<(histogram: OutputHistogram) => void>();
    let drawn = false;
    let pending = false;
    let lastCopy = -Infinity;
    let lastWords: number[] = [];

    function onMapped() {
        const words = Array.from(new Uint32Array(staging.getMappedRange()));
        staging.unmap();
        pending = false;
        if (sameNumbers(words, lastWords)) return;
        lastWords = words;
        const histogram = outputHistogramOf(words);
        listeners.forEach((listener) => listener(histogram));
    }

    return {
        bins,
        clear(encoder: GPUCommandEncoder) {
            encoder.clearBuffer(bins);
            drawn = true;
        },
        poll(now: number) {
            if (!drawn || pending || now - lastCopy < READBACK_INTERVAL_MS) return;
            const encoder = device.createCommandEncoder({ label: 'output-histogram-copy' });
            encoder.copyBufferToBuffer(bins, 0, staging, 0, size);
            device.queue.submit([encoder.finish()]);
            drawn = false;
            pending = true;
            lastCopy = now;
            // A rejection (a lost device) is swallowed and `pending` stays set: no readback after it.
            staging.mapAsync(GPUMapMode.READ).then(onMapped, () => undefined);
        },
        subscribe(listener: (histogram: OutputHistogram) => void) {
            listeners.add(listener);
            // A new listener gets the next reading even when it equals one emitted before it subscribed.
            lastWords = [];
            return () => void listeners.delete(listener);
        },
    };
}
