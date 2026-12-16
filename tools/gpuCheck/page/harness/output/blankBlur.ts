import type { BoundBlur } from '../../../../../packages/explorer/src/services/mosaicOverlay/@types/BoundBlur';
import { BLUR_FRAME_BYTES } from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';

/** Runs in the page: a blur the output pass binds but a case never reads, a zero row (σ 0) and a 1×1 target of `format`. */
export function blankBlur(device: GPUDevice, format: GPUTextureFormat): BoundBlur {
    return {
        row: device.createBuffer({
            label: 'gpucheck-blank-blur-row',
            size: BLUR_FRAME_BYTES,
            usage: GPUBufferUsage.UNIFORM,
        }),
        target: device.createTexture({
            label: 'gpucheck-blank-blur-target',
            size: [1, 1],
            format,
            usage: GPUTextureUsage.TEXTURE_BINDING,
        }),
    };
}
