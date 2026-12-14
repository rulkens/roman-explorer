import type { MosaicDisplay } from '../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../../packages/explorer/src/@types/overlay/OverlayView';
import { createChromaPasses } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/createChromaPasses';
import { encodeFullscreen } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/encodeFullscreen';
import { outputBindGroup } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/outputBindGroup';
import {
    BLUR_FRAME_BYTES,
    LOCAL_CONTRAST_SAMPLER,
    LOCAL_CONTRAST_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { chromaFrame } from '../../../../packages/explorer/src/utils/display/frame/chromaFrame';
import type { CheckPipelines } from '../../@types/CheckPipelines';
import { gpuBuffer } from './gpuBuffer';
import { readTexture } from './readTexture';

/**
 * Runs in the page: the overlay's chroma blur (`createChromaPasses` at `chromaFrame(view, shown.chroma.radius)`) and
 * output pass over a synthetic display target whose texel (i, j) holds `picture(i, j)` (display-linear rgb and the
 * coverage), onto rgba32float. No base view (σ 0). Returns the output's rgba, row-major.
 */
export async function chromaOutput(
    device: GPUDevice,
    { chroma: pipelines, output }: CheckPipelines,
    shown: MosaicDisplay,
    view: OverlayView,
    picture: (i: number, j: number) => number[],
): Promise<Float32Array> {
    const [width, height] = view.size;
    const data = new Float32Array(width * height * 4);
    for (let j = 0; j < height; j++)
        for (let i = 0; i < width; i++) data.set(picture(i, j), (j * width + i) * 4);
    const display = device.createTexture({
        size: [width, height],
        format: 'rgba32float',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture({ texture: display }, data, { bytesPerRow: width * 16 }, [
        width,
        height,
    ]);
    const chroma = createChromaPasses(device, pipelines, display);
    const frame = chromaFrame(view, shown.chroma.radius);
    chroma.update(frame, display);
    const target = device.createTexture({
        size: [width, height],
        format: 'rgba32float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const group = outputBindGroup(
        device,
        output,
        gpuBuffer(device, packDisplay(shown, []).display, GPUBufferUsage.UNIFORM),
        display,
        device.createBuffer({ size: BLUR_FRAME_BYTES, usage: GPUBufferUsage.UNIFORM }),
        device.createTexture({
            size: [1, 1],
            format: LOCAL_CONTRAST_TARGET.format,
            usage: GPUTextureUsage.TEXTURE_BINDING,
        }),
        device.createSampler(LOCAL_CONTRAST_SAMPLER),
        chroma.row,
        chroma.target,
    );
    const encoder = device.createCommandEncoder();
    encodeFullscreen(encoder, [
        ...(frame.sigmaPx > 0 ? chroma.passes : []),
        { pipeline: output, group, target },
    ]);
    device.queue.submit([encoder.finish()]);
    return new Float32Array(await readTexture(device, target, width * 16));
}
