import { createFrameRenderer } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/frameRenderer';
import { createHistogramCount } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/createHistogramCount';
import { createHistogramReadback } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/histogramReadback';
import { histogramCountPipeline } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import { createTextures } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import { CLIP_INSPECT_OFF } from '../../../../../packages/explorer/src/utils/mosaic/histogram/histogram.constants';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../../../packages/explorer/src/@types/overlay/OverlayView';
import type { RenderFrame } from '../../../../../packages/explorer/src/@types/overlay/frame/RenderFrame';
import { devicePx } from '../../../../../packages/explorer/src/utils/display/frame/devicePx';
import { CHECK_OPACITY } from '../../../gpuCheck.constants';
import type { AccumulateMember } from '../../../@types/AccumulateMember';
import { checkDraws } from '../checkDraws';

/**
 * Runs in the page: a whole frame of the overlay at `view`'s device size through the overlay's own frame renderer,
 * one member per colour group (`groups[g]`, each a quad over the screen), onto a `format` target. `encode` records
 * one frame into an encoder; `encodeCount` the count pass over it into `readback`'s bins, as a read frame's `poll` does.
 */
export function frameRig(
    device: GPUDevice,
    format: GPUTextureFormat,
    shown: MosaicDisplay,
    view: OverlayView,
    groups: AccumulateMember[],
) {
    const size = devicePx(view);
    const renderer = createFrameRenderer(device, format);
    const draws = checkDraws(device, createTextures(device), view, groups);
    const frame: RenderFrame = {
        view,
        window: { origin: [0, 0], size },
        display: shown,
        opacity: CHECK_OPACITY,
        inspect: CLIP_INSPECT_OFF,
    };
    const target = device.createTexture({
        label: 'gpucheck-output-target',
        size,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    const readback = createHistogramReadback(device);
    const countPipeline = histogramCountPipeline(device, renderer.outputLayout);
    const count = createHistogramCount(device, countPipeline, readback.bins);
    return {
        encode: (encoder: GPUCommandEncoder) => renderer.render(frame, draws, target, encoder),
        readback,
        encodeCount: (encoder: GPUCommandEncoder) => renderer.encodeCount(encoder, count),
    };
}
