import type { FullscreenPass } from '../@types/FullscreenPass';
import { FULLSCREEN_VERTICES } from '../mosaicOverlay.constants';

/**
 * The frame's last passes, after `encodeFrame`, in order, each clearing its target: the base view's blur when it is
 * drawn, then the output pass (local contrast, finish, sRGB, opacity). Shared by the frame loop and gpu-check, as
 * `encodeFrame` is.
 */
export function encodeOutput(encoder: GPUCommandEncoder, passes: FullscreenPass[]): void {
    for (const { pipeline, group, target } of passes) {
        const pass = encoder.beginRenderPass({
            colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store' }],
        });
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, group);
        pass.draw(FULLSCREEN_VERTICES);
        pass.end();
    }
}
