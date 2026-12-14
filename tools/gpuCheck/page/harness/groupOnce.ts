import { createAnchorPass } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/createAnchorPass';
import { encodeFrame } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeFrame';
import { createTextures } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import {
    COMPOSITE_TARGET,
    DISPLAY_TARGET,
    GROUP_TARGET,
    LUMINANCE_TARGET,
    SOFTNESS_TARGET,
    WEAKEST_SNR_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { CLIP_INSPECT_OFF } from '../../../../packages/explorer/src/utils/mosaic/histogram/histogram.constants';
import { packView } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { fullWindow } from '../../../../packages/explorer/src/utils/display/frame/fullWindow';
import { viewBasis } from '../../../../packages/explorer/src/utils/sky/viewBasis';
import type { MosaicDisplay } from '../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { AccumulateMember } from '../../@types/AccumulateMember';
import type { CheckPipelines } from '../../@types/CheckPipelines';
import type { CompositeTexel } from '../../@types/CompositeTexel';
import {
    CHECK_OPACITY,
    CHECK_TARGET_PX,
    CHECK_TEXEL,
    CHECK_VIEW,
    READBACK_ROW_BYTES,
} from '../../gpuCheck.constants';
import { checkQuad } from './quad/checkQuad';
import { gpuBuffer } from './gpuBuffer';
import { uploadMember } from './uploadMember';
import { outputOnto } from './output/outputOnto';
import { readTexture } from './readTexture';

/** IEEE half-float bits to a number, NaN and Infinity included: balanceCheck fails on a NaN. */
function halfToFloat(bits: number): number {
    const exponent = (bits >> 10) & 0x1f;
    if (exponent === 0x1f) return bits & 0x3ff ? NaN : (bits & 0x8000 ? -1 : 1) * Infinity;
    const magnitude = exponent
        ? 2 ** (exponent - 15) * (1 + (bits & 0x3ff) / 1024)
        : 2 ** -14 * ((bits & 0x3ff) / 1024);
    return bits & 0x8000 ? -magnitude : magnitude;
}

/**
 * Runs in the page: one frame through the overlay's own `encodeFrame` and output pass, each member a quad over the
 * whole target.
 * `groups` are the colour groups' members (group k's record at k · 256 B).
 * `shown.balance` adds the anchor pass. Returns the composite pair, the luminance target, the resolve's and the
 * output pass's rgb at CHECK_TEXEL.
 */
export async function groupOnce(
    device: GPUDevice,
    { accumulate, composite, resolve, output, outputLayout, anchor, format }: CheckPipelines,
    shown: MosaicDisplay,
    groups: AccumulateMember[][],
): Promise<CompositeTexel> {
    const sized = (format: GPUTextureFormat, usage: number, label: string) =>
        device.createTexture({
            label,
            size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
            format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | usage,
        });
    const readable = GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING;
    const members = sized(
        GROUP_TARGET.format,
        GPUTextureUsage.TEXTURE_BINDING,
        'gpucheck-group-target',
    );
    const sums = sized(COMPOSITE_TARGET.format, readable, 'gpucheck-composite-target');
    const softnesses = sized(SOFTNESS_TARGET.format, readable, 'gpucheck-softness-target');
    const lit = sized(LUMINANCE_TARGET.format, readable, 'gpucheck-luminance-target');
    const weakest = sized(
        WEAKEST_SNR_TARGET.format,
        GPUTextureUsage.TEXTURE_BINDING,
        'gpucheck-weakest-snr-target',
    );
    const resolved = sized(DISPLAY_TARGET.format, readable, 'gpucheck-display-target');
    const target = sized(format, GPUTextureUsage.COPY_SRC, 'gpucheck-output-target');

    const sources = groups.flat();
    const packed = packDisplay(
        shown,
        CHECK_OPACITY,
        CLIP_INSPECT_OFF,
        sources.map((m) => m.draw),
    );
    const uniform = (data: Float32Array<ArrayBuffer>, label: string) =>
        gpuBuffer(device, data, GPUBufferUsage.UNIFORM, label);
    const displayRow = uniform(packed.display, 'gpucheck-display-row');
    const records = uniform(packed.layers, 'gpucheck-layer-records');
    const view = uniform(
        packView(
            viewBasis(CHECK_VIEW.centre, CHECK_VIEW.rotationDeg),
            CHECK_VIEW,
            fullWindow(CHECK_VIEW),
        ),
        'gpucheck-view-row',
    );
    const bind = (pipeline: GPURenderPipeline, resources: GPUBindingResource[], label: string) =>
        device.createBindGroup({
            label,
            layout: pipeline.getBindGroupLayout(0),
            entries: resources.map((resource, binding) => ({ binding, resource })),
        });
    const anchors = createAnchorPass(device, anchor, displayRow);
    const quad = checkQuad(device);
    const textures = createTextures(device);

    const encoder = device.createCommandEncoder();
    encodeFrame(device, encoder, {
        anchor: anchors.passOver(packed.anchors),
        accumulate,
        composite,
        resolve,
        frameGroup: bind(
            accumulate,
            [{ buffer: view }, { buffer: displayRow }],
            'gpucheck-accumulate-frame-group',
        ),
        compositeGroup: bind(
            composite,
            [{ buffer: displayRow }, members.createView()],
            'gpucheck-composite-frame-group',
        ),
        resolveGroup: bind(
            resolve,
            [
                { buffer: displayRow },
                sums.createView(),
                softnesses.createView(),
                lit.createView(),
                anchors.target.createView(),
                weakest.createView(),
            ],
            'gpucheck-resolve-group',
        ),
        groupBuffer: uniform(packed.groups, 'gpucheck-group-records'),
        members,
        sums,
        softnesses,
        luminance: lit,
        weakest,
        display: resolved,
        groupCounts: groups.map((group) => group.length),
        firstRecord: 0,
        sourceGroup: (k) =>
            textures.bindGroup(
                uploadMember(textures, sources[k], k),
                accumulate.getBindGroupLayout(1),
                records,
            ),
        sourceMesh: () => quad,
    });
    outputOnto(
        device,
        encoder,
        { output, outputLayout },
        displayRow,
        { display: resolved, luminance: lit },
        target,
    );
    device.queue.submit([encoder.finish()]);

    const [tx, ty] = CHECK_TEXEL;
    const [pair, soft, luminance, display, out] = await Promise.all(
        [sums, softnesses, lit, resolved, target].map((t) => readTexture(device, t)),
    );
    const halves = (bytes: ArrayBuffer, count: number) =>
        Array.from(new Uint16Array(bytes, ty * READBACK_ROW_BYTES + tx * 8, count), halfToFloat);
    const rgb = new Float32Array(out, ty * READBACK_ROW_BYTES + tx * 16, 3);
    return {
        rgba: halves(pair, 4),
        softness: halfToFloat(new Uint16Array(soft, ty * READBACK_ROW_BYTES + tx * 2, 1)[0]),
        luminance: halves(luminance, 4),
        linear: halves(display, 3),
        rgb: Array.from(rgb),
    };
}
