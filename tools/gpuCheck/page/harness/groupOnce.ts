import { encodeFrame } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeFrame';
import {
    accumulatePipeline,
    compositePipeline,
    resolvePipeline,
} from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import {
    COMPOSITE_TARGET,
    DISPLAY_TARGET,
    GROUP_TARGET,
    LAYER_RECORD_BYTES,
    LUMINANCE_TARGET,
    SOFTNESS_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { packView } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { viewBasis } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/viewBasis';
import type { MosaicDisplay } from '../../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { AccumulateMember } from '../../@types/AccumulateMember';
import type { CompositeTexel } from '../../@types/CompositeTexel';
import {
    CHECK_OUTPUT_FORMAT,
    CHECK_TARGET_PX,
    CHECK_TEXEL,
    CHECK_VIEW,
    READBACK_ROW_BYTES,
} from '../../gpuCheck.constants';
import { checkQuad } from './checkQuad';
import { gpuBuffer } from './gpuBuffer';
import { memberTexture } from './memberTexture';
import { outputOnto } from './outputOnto';
import { readTexture } from './readTexture';

/** IEEE half-float bits to a number (normals and subnormals; the checks write neither Infinity nor NaN). */
function halfToFloat(bits: number): number {
    const exponent = (bits >> 10) & 0x1f;
    const magnitude = exponent
        ? 2 ** (exponent - 15) * (1 + (bits & 0x3ff) / 1024)
        : 2 ** -14 * ((bits & 0x3ff) / 1024);
    return bits & 0x8000 ? -magnitude : magnitude;
}

/**
 * Runs in the page: one frame through the overlay's own `encodeFrame` and output pass, each member a quad over the
 * whole target.
 * `groups` are the colour groups' members (group k's record at k · 256 B), `luminance` the luminance filter's.
 * Returns the composite pair and the output pass's rgb at CHECK_TEXEL.
 */
export async function groupOnce(
    device: GPUDevice,
    shown: MosaicDisplay,
    groups: AccumulateMember[][],
    luminance: AccumulateMember[] = [],
): Promise<CompositeTexel> {
    const sized = (format: GPUTextureFormat, usage: number) =>
        device.createTexture({
            size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
            format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | usage,
        });
    const readable = GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING;
    const members = sized(GROUP_TARGET.format, GPUTextureUsage.TEXTURE_BINDING);
    const sums = sized(COMPOSITE_TARGET.format, readable);
    const softnesses = sized(SOFTNESS_TARGET.format, readable);
    const lit = sized(LUMINANCE_TARGET.format, GPUTextureUsage.TEXTURE_BINDING);
    const resolved = sized(DISPLAY_TARGET.format, GPUTextureUsage.TEXTURE_BINDING);
    const output = sized(CHECK_OUTPUT_FORMAT, GPUTextureUsage.COPY_SRC);
    const accumulate = accumulatePipeline(device, GROUP_TARGET);
    const composite = compositePipeline(device);
    const resolve = resolvePipeline(device);

    const sources = [...groups.flat(), ...luminance];
    const packed = packDisplay(
        shown,
        sources.map((m) => m.draw),
    );
    const uniform = (data: Float32Array<ArrayBuffer>) =>
        gpuBuffer(device, data, GPUBufferUsage.UNIFORM);
    const display = uniform(packed.display);
    const records = uniform(packed.layers);
    const view = uniform(
        packView(viewBasis(CHECK_VIEW.centre, CHECK_VIEW.rotationDeg), CHECK_VIEW),
    );
    const bind = (pipeline: GPURenderPipeline, resources: GPUBindingResource[]) =>
        device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: resources.map((resource, binding) => ({ binding, resource })),
        });
    const quad = checkQuad(device);

    const encoder = device.createCommandEncoder();
    encodeFrame(device, encoder, {
        accumulate,
        composite,
        resolve,
        frameGroup: bind(accumulate, [{ buffer: view }, { buffer: display }]),
        compositeGroup: bind(composite, [{ buffer: display }, members.createView()]),
        resolveGroup: bind(resolve, [
            { buffer: display },
            sums.createView(),
            softnesses.createView(),
            lit.createView(),
        ]),
        groupBuffer: uniform(packed.groups),
        members,
        sums,
        softnesses,
        luminance: lit,
        display: resolved,
        groupCounts: groups.map((group) => group.length),
        luminanceCount: luminance.length,
        sourceGroup: (k) =>
            device.createBindGroup({
                layout: accumulate.getBindGroupLayout(1),
                entries: [
                    { binding: 0, resource: { buffer: records, size: LAYER_RECORD_BYTES } },
                    { binding: 1, resource: memberTexture(device, sources[k].values).createView() },
                ],
            }),
        sourceMesh: () => quad,
    });
    outputOnto(device, encoder, display, resolved, output);
    device.queue.submit([encoder.finish()]);

    const [tx, ty] = CHECK_TEXEL;
    const [pair, soft, out] = await Promise.all(
        [sums, softnesses, output].map((t) => readTexture(device, t)),
    );
    const rgba = new Uint16Array(pair, ty * READBACK_ROW_BYTES + tx * 8, 4);
    const rgb = new Float32Array(out, ty * READBACK_ROW_BYTES + tx * 16, 3);
    return {
        rgba: Array.from(rgba, halfToFloat),
        softness: halfToFloat(new Uint16Array(soft, ty * READBACK_ROW_BYTES + tx * 2, 1)[0]),
        rgb: Array.from(rgb),
    };
}
