import type { ChromaFrame } from '../../../@types/overlay/frame/ChromaFrame';
import type { FullscreenPass } from '../@types/FullscreenPass';
import type { SizedTargets } from '../@types/SizedTargets';
import { BLUR_FRAME_BYTES, CHROMA_COARSE_BYTES, CHROMA_TARGET } from '../mosaicOverlay.constants';
import { packBlurFrame } from '../utils/packBlurFrame';
import { blurPasses } from './blurPasses';

/**
 * A chroma blur over a screen's display target, its taps weighed by the luminance target's saturation (spec C5, C14):
 * its row (the output binds it beside `target`) and the across and down passes through `blurPasses`, rebuilt when the
 * screen's targets or the frame's size change. The frame loop and gpu-check run `passes` only while the frame's σ > 0.
 * Starts on `screen` at 1 × 1, so `target` always exists.
 */
export function createChromaPasses(
    device: GPUDevice,
    pipelines: GPURenderPipeline[],
    screen: Pick<SizedTargets, 'display' | 'luminance'>,
) {
    const uniform = (size: number) =>
        device.createBuffer({ size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const row = uniform(BLUR_FRAME_BYTES);
    const coarse = uniform(CHROMA_COARSE_BYTES);
    let source = screen;
    let passes: FullscreenPass[] = [];
    const build = (from: typeof screen, [width, height]: number[]) => {
        passes.forEach(({ target }) => target.destroy());
        const sources = [
            from.display.createView(),
            { buffer: coarse },
            from.luminance.createView(),
        ];
        passes = blurPasses(device, pipelines, row, sources, {
            format: CHROMA_TARGET.format,
            size: [width, height],
        });
        source = from;
    };
    build(screen, [1, 1]);
    return {
        row,
        get passes(): FullscreenPass[] {
            return passes;
        },
        get target(): GPUTexture {
            return passes[1].target;
        },
        /** Writes `frame`'s rows over `from`; true when the passes were rebuilt, so what binds `target` re-binds. */
        update(frame: ChromaFrame, from: typeof screen): boolean {
            device.queue.writeBuffer(row, 0, packBlurFrame(frame));
            device.queue.writeBuffer(coarse, 0, new Float32Array([frame.factor, 0, 0, 0]));
            const { width, height } = passes[1].target;
            const same = from.display === source.display && from.luminance === source.luminance;
            if (same && width === frame.size[0] && height === frame.size[1]) return false;
            build(from, frame.size);
            return true;
        },
    };
}
