import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../../../packages/explorer/src/@types/overlay/OverlayView';
import { createChromaPasses } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/createChromaPasses';
import { encodeFullscreen } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/encodeFullscreen';
import { outputBindGroup } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/outputBindGroup';
import {
    BLUR_SAMPLER,
    LOCAL_CONTRAST_TARGET,
} from '../../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import { CLIP_INSPECT_OFF } from '../../../../../packages/explorer/src/utils/mosaic/histogram/histogram.constants';
import { chromaFrame } from '../../../../../packages/explorer/src/utils/display/frame/chromaFrame';
import { fullWindow } from '../../../../../packages/explorer/src/utils/display/frame/fullWindow';
import { CHECK_OPACITY } from '../../../gpuCheck.constants';
import { COVERAGE_FILL_ARCSEC } from '../../../../../packages/explorer/src/utils/display/frame/frame.constants';
import type { CheckPipelines } from '../../../@types/CheckPipelines';
import { blankBlur } from './blankBlur';
import { gpuBuffer } from '../gpuBuffer';
import { readTexture } from '../readTexture';

/**
 * Runs in the page: the overlay's chroma blurs (`createChromaPasses`: colour noise at `shown.chroma.radius`, the
 * coverage fill at COVERAGE_FILL_ARCSEC) and output pass over a synthetic display target whose texel (i, j) holds
 * `picture(i, j)` (display-linear rgb and the coverage), and a luminance target whose alpha is `saturation(i, j)`,
 * onto rgba32float. No base view (σ 0). Returns the output's rgba, row-major.
 */
export async function chromaOutput(
    device: GPUDevice,
    { chroma: pipelines, output, outputLayout }: CheckPipelines,
    shown: MosaicDisplay,
    view: OverlayView,
    picture: (i: number, j: number) => number[],
    saturation: (i: number, j: number) => number = () => 0,
): Promise<Float32Array> {
    const [width, height] = view.size;
    /** An rgba32float texture whose texel (i, j) holds `texel(i, j)`. */
    const texture = (texel: (i: number, j: number) => number[], label: string) => {
        const data = new Float32Array(width * height * 4);
        for (let j = 0; j < height; j++)
            for (let i = 0; i < width; i++) data.set(texel(i, j), (j * width + i) * 4);
        const t = device.createTexture({
            label,
            size: [width, height],
            format: 'rgba32float',
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        });
        device.queue.writeTexture({ texture: t }, data, { bytesPerRow: width * 16 }, [
            width,
            height,
        ]);
        return t;
    };
    const screen = {
        display: texture(picture, 'gpucheck-display-target'),
        luminance: texture((i, j) => [0, 0, 0, saturation(i, j)], 'gpucheck-luminance-target'),
    };
    const [chroma, fill] = [0, 1].map(() => createChromaPasses(device, pipelines, screen));
    const frame = chromaFrame(view, fullWindow(view), shown.chroma.radius);
    chroma.update(frame, screen);
    fill.update(chromaFrame(view, fullWindow(view), COVERAGE_FILL_ARCSEC), screen);
    const target = device.createTexture({
        label: 'gpucheck-output-target',
        size: [width, height],
        format: 'rgba32float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const group = outputBindGroup(
        device,
        outputLayout,
        gpuBuffer(
            device,
            packDisplay(shown, CHECK_OPACITY, CLIP_INSPECT_OFF, []).display,
            GPUBufferUsage.UNIFORM,
            'gpucheck-display-row',
        ),
        screen,
        device.createSampler(BLUR_SAMPLER),
        {
            contrast: blankBlur(device, LOCAL_CONTRAST_TARGET.format),
            chroma,
            fill,
        },
    );
    const encoder = device.createCommandEncoder();
    encodeFullscreen(encoder, [
        ...(frame.sigmaPx > 0 ? chroma.passes : []),
        ...fill.passes,
        { pipeline: output, group, target },
    ]);
    device.queue.submit([encoder.finish()]);
    return new Float32Array(await readTexture(device, target, width * 16));
}
