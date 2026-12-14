import type { FullscreenPass } from '../../@types/FullscreenPass';
import { LOCAL_CONTRAST_TARGET } from '../../mosaicOverlay.constants';
import { fullscreenPass } from './fullscreenPass';

/**
 * The base view's two blur passes over its `source` (the display target), at its size: across into one target, down
 * into the next, whose texture the output pass samples. Both bind the frame row at 0.
 * Pipelines: `localContrastPipelines`.
 */
export function blurPasses(
    device: GPUDevice,
    [across, down]: GPURenderPipeline[],
    frameBuffer: GPUBuffer,
    source: GPUTexture,
): FullscreenPass[] {
    const texture = (label: string) =>
        device.createTexture({
            label,
            size: [source.width, source.height],
            format: LOCAL_CONTRAST_TARGET.format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        });
    const row = { buffer: frameBuffer };
    const first = fullscreenPass(
        device,
        across,
        [row, source.createView()],
        texture('contrast-across-target'),
        'contrast-across-group',
    );
    const second = fullscreenPass(
        device,
        down,
        [row, first.target.createView()],
        texture('contrast-down-target'),
        'contrast-down-group',
    );
    return [first, second];
}
