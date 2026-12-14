import { encodeFullscreen } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeFullscreen';
import { outputBindGroup } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/outputBindGroup';
import {
    BLUR_FRAME_BYTES,
    CHROMA_TARGET,
    LOCAL_CONTRAST_SAMPLER,
    LOCAL_CONTRAST_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';

/**
 * Runs in the page: the overlay's own output pass after a resolve into `display`, onto `target` (`output`'s format).
 * No base view and no chroma blur: 1×1 blank targets and zero rows (σ 0), which these cases never read.
 */
export function outputOnto(
    device: GPUDevice,
    encoder: GPUCommandEncoder,
    output: GPURenderPipeline,
    displayRow: GPUBuffer,
    display: GPUTexture,
    target: GPUTexture,
): void {
    const base = device.createTexture({
        size: [1, 1],
        format: LOCAL_CONTRAST_TARGET.format,
        usage: GPUTextureUsage.TEXTURE_BINDING,
    });
    const [contrastRow, chromaRow] = [0, 1].map(() =>
        device.createBuffer({ size: BLUR_FRAME_BYTES, usage: GPUBufferUsage.UNIFORM }),
    );
    const chroma = device.createTexture({
        size: [1, 1],
        format: CHROMA_TARGET.format,
        usage: GPUTextureUsage.TEXTURE_BINDING,
    });
    const group = outputBindGroup(
        device,
        output,
        displayRow,
        display,
        contrastRow,
        base,
        device.createSampler(LOCAL_CONTRAST_SAMPLER),
        chromaRow,
        chroma,
    );
    encodeFullscreen(encoder, [{ pipeline: output, group, target }]);
}
