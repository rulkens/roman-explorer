import { TIMESTAMP_SLOTS } from '../../checks/cost/frameCostCheck.constants';

/**
 * Runs in the page: the GPU milliseconds from the first to the last pass (render or compute) `encode` records, by
 * timestamp-query (the device must have the feature). Each pass gets its own begin and end slot through a wrapper over
 * the encoder, so the frame's own pass code needs no hook; the frame is first begin to last end, gaps between passes
 * included.
 */
export async function timeFrame(
    device: GPUDevice,
    encode: (encoder: GPUCommandEncoder) => void,
): Promise<number> {
    const querySet = device.createQuerySet({ type: 'timestamp', count: TIMESTAMP_SLOTS });
    const encoder = device.createCommandEncoder();
    let passes = 0;
    const timed = new Proxy(encoder, {
        get(target, name) {
            const member = Reflect.get(target, name, target);
            if (name !== 'beginRenderPass' && name !== 'beginComputePass')
                return typeof member === 'function' ? member.bind(target) : member;
            return (descriptor: GPURenderPassDescriptor | GPUComputePassDescriptor = {}) =>
                member.call(target, {
                    ...descriptor,
                    timestampWrites: {
                        querySet,
                        beginningOfPassWriteIndex: 2 * passes,
                        endOfPassWriteIndex: 2 * passes++ + 1,
                    },
                });
        },
    });
    encode(timed);
    if (2 * passes > TIMESTAMP_SLOTS) throw new Error(`${passes} passes: raise TIMESTAMP_SLOTS`);
    const bytes = 8 * TIMESTAMP_SLOTS;
    const resolved = device.createBuffer({
        label: 'gpucheck-timestamps',
        size: bytes,
        usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
    });
    const readback = device.createBuffer({
        label: 'gpucheck-timestamps-readback',
        size: bytes,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    encoder.resolveQuerySet(querySet, 0, TIMESTAMP_SLOTS, resolved, 0);
    encoder.copyBufferToBuffer(resolved, 0, readback, 0, bytes);
    device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const ticks = new BigUint64Array(readback.getMappedRange().slice(0));
    readback.unmap();
    querySet.destroy();
    return Number(ticks[2 * passes - 1] - ticks[0]) / 1e6;
}
