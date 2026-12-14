import type { ChromaFrame } from '../../../@types/overlay/frame/ChromaFrame';
import type { FullscreenPass } from '../@types/FullscreenPass';
import { BLUR_FRAME_BYTES, CHROMA_COARSE_BYTES, CHROMA_TARGET } from '../mosaicOverlay.constants';
import { packBlurFrame } from '../utils/packBlurFrame';
import { blurPasses } from './blurPasses';

/**
 * A chroma blur over a display target (spec C5): its row (the output binds it beside `target`) and the across and down
 * passes through `blurPasses`, rebuilt when the display target or the frame's size changes. The frame loop and
 * gpu-check run `passes` only while the frame's σ > 0. Starts on `display` at 1 × 1, so `target` always exists.
 */
export function createChromaPasses(
    device: GPUDevice,
    pipelines: GPURenderPipeline[],
    display: GPUTexture,
) {
    const uniform = (size: number) =>
        device.createBuffer({ size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const row = uniform(BLUR_FRAME_BYTES);
    const coarse = uniform(CHROMA_COARSE_BYTES);
    let source = display;
    let passes: FullscreenPass[] = [];
    const build = (from: GPUTexture, [width, height]: number[]) => {
        passes.forEach(({ target }) => target.destroy());
        passes = blurPasses(device, pipelines, row, [from.createView(), { buffer: coarse }], {
            format: CHROMA_TARGET.format,
            size: [width, height],
        });
        source = from;
    };
    build(display, [1, 1]);
    return {
        row,
        get passes(): FullscreenPass[] {
            return passes;
        },
        get target(): GPUTexture {
            return passes[1].target;
        },
        /** Writes `frame`'s rows over `from`; true when the passes were rebuilt, so what binds `target` re-binds. */
        update(frame: ChromaFrame, from: GPUTexture): boolean {
            device.queue.writeBuffer(row, 0, packBlurFrame(frame));
            device.queue.writeBuffer(coarse, 0, new Float32Array([frame.factor, 0, 0, 0]));
            const { width, height } = passes[1].target;
            if (from === source && width === frame.size[0] && height === frame.size[1])
                return false;
            build(from, frame.size);
            return true;
        },
    };
}
