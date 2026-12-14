import type { BlurTarget } from '../@types/BlurTarget';
import type { FullscreenPass } from '../@types/FullscreenPass';
import { fullscreenPass } from './fullscreenPass';

/**
 * A blur's two passes (`blurPipelines`, across then down), each into a fresh `target`-sized texture; the down pass's
 * is the one its reader samples. Across binds the frame row at 0, then `sources` from 1 in order; down binds the row
 * and across's target.
 */
export function blurPasses(
    device: GPUDevice,
    [across, down]: GPURenderPipeline[],
    frameBuffer: GPUBuffer,
    sources: GPUBindingResource[],
    target: BlurTarget,
): FullscreenPass[] {
    const texture = () =>
        device.createTexture({
            size: target.size,
            format: target.format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        });
    const row = { buffer: frameBuffer };
    const first = fullscreenPass(device, across, [row, ...sources], texture());
    return [first, fullscreenPass(device, down, [row, first.target.createView()], texture())];
}
