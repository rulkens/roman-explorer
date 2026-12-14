import { encodeOutput } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/encodeOutput';
import { outputBindGroup } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/outputBindGroup';
import {
    CHROMA_TARGET,
    BLUR_SAMPLER,
    LOCAL_CONTRAST_TARGET,
} from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { blankBlur } from './blankBlur';
import type { SizedTargets } from '../../../../../packages/explorer/src/services/mosaicOverlay/@types/SizedTargets';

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
    const group = outputBindGroup(
        device,
        output,
        displayRow,
        screen,
        device.createSampler(BLUR_SAMPLER),
        {
            contrast: blankBlur(device, LOCAL_CONTRAST_TARGET.format),
            chroma: blankBlur(device, CHROMA_TARGET.format),
            fill: blankBlur(device, CHROMA_TARGET.format),
        },
    );
    encodeOutput(encoder, [], { pipeline: output, group, target });
}
