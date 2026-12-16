import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { HISTOGRAM_TILE_PX } from '../../mosaicOverlay.constants';

/** The count pass: recounts the screen's output colour into `bins`, one workgroup per HISTOGRAM_TILE_PX² tile. The
 * caller clears `bins` first; `outputGroup` is the output pass's own bind group (`outputGroupLayout`). */
export function createHistogramCount(
    device: GPUDevice,
    pipeline: GPUComputePipeline,
    bins: GPUBuffer,
) {
    const binsGroup = device.createBindGroup({
        label: 'histogram-bins-group',
        layout: pipeline.getBindGroupLayout(1),
        entries: [{ binding: 0, resource: { buffer: bins } }],
    });
    return {
        /** `[width, height]`: the display target's size in px. */
        encode(encoder: GPUCommandEncoder, outputGroup: GPUBindGroup, [width, height]: Vec2): void {
            const pass = encoder.beginComputePass({ label: 'histogram-count-pass' });
            pass.setPipeline(pipeline);
            pass.setBindGroup(0, outputGroup);
            pass.setBindGroup(1, binsGroup);
            pass.dispatchWorkgroups(
                Math.ceil(width / HISTOGRAM_TILE_PX),
                Math.ceil(height / HISTOGRAM_TILE_PX),
            );
            pass.end();
        },
    };
}
