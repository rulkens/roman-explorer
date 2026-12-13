import type { OutputPasses } from '../@types/OutputPasses';
import { FULLSCREEN_VERTICES } from '../mosaicOverlay.constants';

/**
 * The frame's last pass, after `encodeFrame`: finish, sRGB and opacity over the display target onto `target`. Shared
 * by the frame loop and gpu-check, as `encodeFrame` is.
 */
export function encodeOutput(
    encoder: GPUCommandEncoder,
    { output, group, target }: OutputPasses,
): void {
    const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(output);
    pass.setBindGroup(0, group);
    pass.draw(FULLSCREEN_VERTICES);
    pass.end();
}
