import type { OutputHistogram } from '../../../@types/overlay/histogram/OutputHistogram';
import { sameNumbers } from '../../../utils/seams/sameNumbers';
import { HISTOGRAM_WORDS, READBACK_INTERVAL_MS } from '../mosaicOverlay.constants';
import { outputHistogramOf } from '../utils/outputHistogramOf';

/**
 * The output pass's histogram on its way to the CPU. `markDrawn` runs after every submitted frame; `poll` runs every
 * tick and, at most every READBACK_INTERVAL_MS after a drawn frame and never while a map is pending, recounts that
 * frame (`encodeCount`, the count pass) into the bins and reads them through one staging buffer, so frames between
 * reads cost nothing and the frame loop never waits. Emits only a histogram that differs from the last it emitted.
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
    let lastRead = -Infinity;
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
        markDrawn() {
            drawn = true;
        },
        // Nothing writes the display target, the blurred targets or the display row between a frame's submit and the
        // next draw, so the count here is the drawn frame's.
        poll(now: number, encodeCount: (encoder: GPUCommandEncoder) => void) {
            if (!drawn || pending || now - lastRead < READBACK_INTERVAL_MS) return;
            const encoder = device.createCommandEncoder({ label: 'output-histogram-count' });
            encoder.clearBuffer(bins);
            encodeCount(encoder);
            encoder.copyBufferToBuffer(bins, 0, staging, 0, size);
            device.queue.submit([encoder.finish()]);
            drawn = false;
            pending = true;
            lastRead = now;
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
