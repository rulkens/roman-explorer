import { encodeFullscreen } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/encodeFullscreen';
import { outputBindGroup } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/outputBindGroup';
import {
    CHROMA_TARGET,
    BLUR_SAMPLER,
    LOCAL_CONTRAST_TARGET,
} from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import type { CheckPipelines } from '../../../@types/CheckPipelines';
import { blankBlur } from './blankBlur';
import type { SizedTargets } from '../../../../../packages/explorer/src/services/mosaicOverlay/@types/SizedTargets';

/**
 * Runs in the page: the overlay's own output pass after a resolve into `screen.display`, its saturation from
 * `screen.luminance`, onto `target` (`output`'s format).
 * No base view and no chroma blurs: 1×1 blank targets and zero rows (σ 0). Full coverage needs no fill, so these
 * cases never read them. Returns the output's bind group, which the count pass reads too.
 */
export function outputOnto(
    device: GPUDevice,
    encoder: GPUCommandEncoder,
    { output, outputLayout }: Pick<CheckPipelines, 'output' | 'outputLayout'>,
    displayRow: GPUBuffer,
    screen: Pick<SizedTargets, 'display' | 'luminance'>,
    target: GPUTexture,
) {
    const group = outputBindGroup(
        device,
        outputLayout,
        displayRow,
        screen,
        device.createSampler(BLUR_SAMPLER),
        {
            contrast: blankBlur(device, LOCAL_CONTRAST_TARGET.format),
            chroma: blankBlur(device, CHROMA_TARGET.format),
            fill: blankBlur(device, CHROMA_TARGET.format),
        },
    );
    encodeFullscreen(encoder, [{ pipeline: output, group, target }]);
    return group;
}
