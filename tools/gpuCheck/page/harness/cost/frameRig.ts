import { createAnchorPass } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/createAnchorPass';
import { createChromaPasses } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/createChromaPasses';
import { encodeFrame } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeFrame';
import { encodeFullscreen } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeFullscreen';
import { outputBindGroup } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/outputBindGroup';
import { createTextures } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import { viewTargets } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/viewTargets';
import {
    BLUR_FRAME_BYTES,
    LOCAL_CONTRAST_SAMPLER,
    LOCAL_CONTRAST_TARGET,
} from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { packView } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { viewBasis } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/viewBasis';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../../../packages/explorer/src/@types/overlay/OverlayView';
import { chromaFrame } from '../../../../../packages/explorer/src/utils/display/frame/chromaFrame';
import { COVERAGE_FILL_ARCSEC } from '../../../../../packages/explorer/src/utils/display/frame/frame.constants';
import { devicePx } from '../../../../../packages/explorer/src/utils/display/frame/devicePx';
import type { AccumulateMember } from '../../../@types/AccumulateMember';
import type { CheckPipelines } from '../../../@types/CheckPipelines';
import { checkQuad } from '../quad/checkQuad';
import { gpuBuffer } from '../gpuBuffer';
import { memberBindGroup } from '../memberBindGroup';

/**
 * Runs in the page: a whole frame of the overlay at `view`'s device size, built once, as the frame loop encodes it:
 * `encodeFrame` over one member per colour group (`groups[g]`, each a quad over the screen), the colour noise blurs
 * while σ > 0, the coverage fill and the output pass onto an rgba8unorm target. The returned function records one
 * frame into an encoder.
 */
export function frameRig(
    device: GPUDevice,
    {
        accumulate,
        composite,
        resolve,
        output,
        anchor,
        chroma: chromaPipelines,
        format,
    }: CheckPipelines,
    shown: MosaicDisplay,
    view: OverlayView,
    groups: AccumulateMember[],
): (encoder: GPUCommandEncoder) => void {
    const size = devicePx(view);
    const packed = packDisplay(
        shown,
        groups.map((m) => m.draw),
    );
    const uniform = (data: Float32Array<ArrayBuffer>) =>
        gpuBuffer(device, data, GPUBufferUsage.UNIFORM);
    const displayRow = uniform(packed.display);
    const records = uniform(packed.layers);
    const viewRow = uniform(packView(viewBasis(view.centre, view.rotationDeg), view));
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
    const blank = (format: GPUTextureFormat) => ({
        row: device.createBuffer({ size: BLUR_FRAME_BYTES, usage: GPUBufferUsage.UNIFORM }),
        target: device.createTexture({
            size: [1, 1],
            format,
            usage: GPUTextureUsage.TEXTURE_BINDING,
        }),
    });
    const outputGroup = outputBindGroup(
        device,
        output,
        displayRow,
        screen,
        device.createSampler(LOCAL_CONTRAST_SAMPLER),
        { contrast: blank(LOCAL_CONTRAST_TARGET.format), chroma, fill },
    );
    const target = device.createTexture({
        size,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });
    const bind = (pipeline: GPURenderPipeline, resources: GPUBindingResource[]) =>
        device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: resources.map((resource, binding) => ({ binding, resource })),
        });
    const frameGroup = bind(accumulate, [{ buffer: viewRow }, { buffer: displayRow }]);
    const groupBuffer = uniform(packed.groups);
    return (encoder) => {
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
}
