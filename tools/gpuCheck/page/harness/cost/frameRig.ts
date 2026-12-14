import { createAnchorPass } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/createAnchorPass';
import { createChromaPasses } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/createChromaPasses';
import { encodeFrame } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeFrame';
import { encodeFullscreen } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/encodeFullscreen';
import { createHistogramCount } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/createHistogramCount';
import { createHistogramReadback } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/histogramReadback';
import { outputBindGroup } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/outputBindGroup';
import { createTextures } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import { viewTargets } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/viewTargets';
import {
    BLUR_SAMPLER,
    LOCAL_CONTRAST_TARGET,
} from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { CLIP_INSPECT_OFF } from '../../../../../packages/explorer/src/utils/mosaic/histogram/histogram.constants';
import { packView } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { viewBasis } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/viewBasis';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../../../packages/explorer/src/@types/overlay/OverlayView';
import { chromaFrame } from '../../../../../packages/explorer/src/utils/display/frame/chromaFrame';
import { CHECK_OPACITY } from '../../../gpuCheck.constants';
import { COVERAGE_FILL_ARCSEC } from '../../../../../packages/explorer/src/utils/display/frame/frame.constants';
import { devicePx } from '../../../../../packages/explorer/src/utils/display/frame/devicePx';
import type { AccumulateMember } from '../../../@types/AccumulateMember';
import type { CheckPipelines } from '../../../@types/CheckPipelines';
import { checkQuad } from '../quad/checkQuad';
import { blankBlur } from '../output/blankBlur';
import { gpuBuffer } from '../gpuBuffer';
import { memberBindGroup } from '../memberBindGroup';

/**
 * Runs in the page: a whole frame of the overlay at `view`'s device size, built once, as the frame loop encodes it:
 * `encodeFrame` over one member per colour group (`groups[g]`, each a quad over the screen), the colour noise blurs
 * while σ > 0, the coverage fill and the output pass onto an rgba8unorm target. `encode` records one frame into an
 * encoder; `encodeCount` the count pass over it into `readback`'s bins, as a read frame's `poll` does.
 */
export function frameRig(
    device: GPUDevice,
    {
        accumulate,
        composite,
        resolve,
        output,
        outputLayout,
        histogramCount,
        anchor,
        chroma: chromaPipelines,
        format,
    }: CheckPipelines,
    shown: MosaicDisplay,
    view: OverlayView,
    groups: AccumulateMember[],
) {
    const size = devicePx(view);
    const packed = packDisplay(
        shown,
        CHECK_OPACITY,
        CLIP_INSPECT_OFF,
        groups.map((m) => m.draw),
    );
    const uniform = (data: Float32Array<ArrayBuffer>, label: string) =>
        gpuBuffer(device, data, GPUBufferUsage.UNIFORM, label);
    const displayRow = uniform(packed.display, 'gpucheck-display-row');
    const records = uniform(packed.layers, 'gpucheck-layer-records');
    const viewRow = uniform(
        packView(viewBasis(view.centre, view.rotationDeg), view),
        'gpucheck-view-row',
    );
    const anchors = createAnchorPass(device, anchor, displayRow);
    const screen = viewTargets(device, composite, resolve, displayRow, anchors.target, size);
    const quad = checkQuad(device, view);
    const textures = createTextures(device);
    const members = groups.map((member, k) =>
        memberBindGroup(textures, member, k, accumulate.getBindGroupLayout(1), records),
    );
    const [chroma, fill] = [0, 1].map(() => createChromaPasses(device, chromaPipelines, screen));
    const frame = chromaFrame(view, shown.chroma.radius);
    chroma.update(frame, screen);
    fill.update(chromaFrame(view, COVERAGE_FILL_ARCSEC), screen);
    const outputGroup = outputBindGroup(
        device,
        outputLayout,
        displayRow,
        screen,
        device.createSampler(BLUR_SAMPLER),
        { contrast: blankBlur(device, LOCAL_CONTRAST_TARGET.format), chroma, fill },
    );
    const target = device.createTexture({
        label: 'gpucheck-output-target',
        size,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    const frameGroup = device.createBindGroup({
        label: 'gpucheck-accumulate-frame-group',
        layout: accumulate.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: viewRow } },
            { binding: 1, resource: { buffer: displayRow } },
        ],
    });
    const groupBuffer = uniform(packed.groups, 'gpucheck-group-records');
    const readback = createHistogramReadback(device);
    const count = createHistogramCount(device, histogramCount, readback.bins);
    const encode = (encoder: GPUCommandEncoder) => {
        encodeFrame(device, encoder, {
            anchor: null,
            accumulate,
            composite,
            resolve,
            ...screen,
            frameGroup,
            groupBuffer,
            firstRecord: 0,
            groupCounts: groups.map(() => 1),
            sourceGroup: (k) => members[k],
            sourceMesh: () => quad,
        });
        encodeFullscreen(encoder, [
            ...(frame.sigmaPx > 0 ? chroma.passes : []),
            ...fill.passes,
            { pipeline: output, group: outputGroup, target },
        ]);
    };
    return {
        encode,
        readback,
        encodeCount: (encoder: GPUCommandEncoder) => count.encode(encoder, outputGroup, size),
    };
}
