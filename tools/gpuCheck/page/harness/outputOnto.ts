import { encodeFullscreen } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeFullscreen';
import { outputBindGroup } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/outputBindGroup';
import {
    BLUR_FRAME_BYTES,
    CHROMA_TARGET,
    LOCAL_CONTRAST_SAMPLER,
    LOCAL_CONTRAST_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import type { SizedTargets } from '../../../../packages/explorer/src/services/mosaicOverlay/@types/SizedTargets';

/**
 * Runs in the page: the overlay's own output pass after a resolve into `screen.display`, its saturation from
 * `screen.luminance`, onto `target` (`output`'s format).
 * No base view and no chroma blurs: 1×1 blank targets and zero rows (σ 0). Full coverage needs no fill, so these
 * cases never read them.
 */
export function outputOnto(
    device: GPUDevice,
    encoder: GPUCommandEncoder,
    output: GPURenderPipeline,
    displayRow: GPUBuffer,
    screen: Pick<SizedTargets, 'display' | 'luminance'>,
    target: GPUTexture,
): void {
    const blank = (format: GPUTextureFormat) => ({
        row: device.createBuffer({ size: BLUR_FRAME_BYTES, usage: GPUBufferUsage.UNIFORM }),
        target: device.createTexture({
            size: [1, 1],
            format,
            usage: GPUTextureUsage.TEXTURE_BINDING,
        }),
    });
    const group = outputBindGroup(
        device,
        output,
        displayRow,
        screen,
        device.createSampler(LOCAL_CONTRAST_SAMPLER),
        {
            contrast: blank(LOCAL_CONTRAST_TARGET.format),
            chroma: blank(CHROMA_TARGET.format),
            fill: blank(CHROMA_TARGET.format),
        },
    );
    encodeFullscreen(encoder, [{ pipeline: output, group, target }]);
}
