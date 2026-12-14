import type { FullscreenPass } from '../../@types/FullscreenPass';
import { FULLSCREEN_VERTICES } from '../../mosaicOverlay.constants';

/**
 * Draws each fullscreen pass in order into its own target, cleared first. `encodeFrame` uses it for the anchor pass and
 * the resolve; the frame loop and gpu-check then run the base view's blur when drawn and the output pass (local
 * contrast, finish, sRGB, opacity) through it.
 */
export function encodeFullscreen(encoder: GPUCommandEncoder, passes: FullscreenPass[]): void {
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
