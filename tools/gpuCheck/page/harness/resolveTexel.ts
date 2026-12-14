import {
    ANCHOR_TARGET,
    ANCHOR_TARGET_SIZE,
    COMPOSITE_TARGET,
    DISPLAY_TARGET,
    LUMINANCE_TARGET,
    SOFTNESS_TARGET,
    WEAKEST_SNR_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { encodeFullscreen } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/encodeFullscreen';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { CLIP_INSPECT_OFF } from '../../../../packages/explorer/src/utils/mosaic/histogram/histogram.constants';
import type { CheckPipelines } from '../../@types/CheckPipelines';
import type { ResolveCase } from '../../@types/ResolveCase';
import { CHECK_OPACITY, CHECK_TARGET_PX } from '../../gpuCheck.constants';
import { clearedTexture } from './clearedTexture';
import { gpuBuffer } from './gpuBuffer';
import { outputOnto } from './output/outputOnto';
import { readTexture } from './readTexture';

/**
 * Runs in the page: the real resolve over a composite pair a clear writes (every texel `summed` and `softness`, no
 * luminance sample), then the output pass onto a `pipelines.format` target; its bytes from readTexture.
 */
export async function resolveTexel(
    device: GPUDevice,
    { resolve, output, outputLayout, histogramCount, format }: CheckPipelines,
    { summed, softness, display: shown }: Pick<ResolveCase, 'summed' | 'softness' | 'display'>,
): Promise<ArrayBuffer> {
    const encoder = device.createCommandEncoder();
    const sums = clearedTexture(
        encoder,
        device,
        COMPOSITE_TARGET.format,
        summed,
        'gpucheck-composite-target',
    );
    const soft = clearedTexture(
        encoder,
        device,
        SOFTNESS_TARGET.format,
        { r: softness, g: 0, b: 0, a: 0 },
        'gpucheck-softness-target',
    );
    // No luminance sample (g 0): the colour stands alone; no saturation (a 0).
    const lum = clearedTexture(
        encoder,
        device,
        LUMINANCE_TARGET.format,
        { r: 0, g: 0, b: 0, a: 0 },
        'gpucheck-luminance-target',
    );
    const sized = (texelFormat: GPUTextureFormat, usage: number, label: string) =>
        device.createTexture({
            label,
            size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
            format: texelFormat,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | usage,
        });
    const resolved = sized(
        DISPLAY_TARGET.format,
        GPUTextureUsage.TEXTURE_BINDING,
        'gpucheck-display-target',
    );
    const target = sized(format, GPUTextureUsage.COPY_SRC, 'gpucheck-output-target');
    const anchors = device.createTexture({
        label: 'gpucheck-anchor-target',
        size: ANCHOR_TARGET_SIZE,
        format: ANCHOR_TARGET.format,
        usage: GPUTextureUsage.TEXTURE_BINDING,
    });
    const weakest = sized(
        WEAKEST_SNR_TARGET.format,
        GPUTextureUsage.TEXTURE_BINDING,
        'gpucheck-weakest-snr-target',
    );
    const displayRow = gpuBuffer(
        device,
        packDisplay(shown, CHECK_OPACITY, CLIP_INSPECT_OFF, []).display,
        GPUBufferUsage.UNIFORM,
        'gpucheck-display-row',
    );
    const group = device.createBindGroup({
        label: 'gpucheck-resolve-group',
        layout: resolve.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: displayRow } },
            { binding: 1, resource: sums.createView() },
            { binding: 2, resource: soft.createView() },
            { binding: 3, resource: lum.createView() },
            // Never drawn: these cases draw no balance, and balanceOn 0 leaves it unread.
            { binding: 4, resource: anchors.createView() },
            // Never read into the colour: these cases draw chroma fade 0.
            { binding: 5, resource: weakest.createView() },
        ],
    });
    encodeFullscreen(encoder, [{ pipeline: resolve, group, target: resolved }]);
    const outputs = { output, outputLayout, histogramCount };
    outputOnto(device, encoder, outputs, displayRow, { display: resolved, luminance: lum }, target);
    device.queue.submit([encoder.finish()]);
    return readTexture(device, target);
}
