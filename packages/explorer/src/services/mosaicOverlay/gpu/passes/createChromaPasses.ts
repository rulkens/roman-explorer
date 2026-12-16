import type { ChromaFrame } from '../../../../@types/overlay/frame/ChromaFrame';
import type { FullscreenPass } from '../../@types/FullscreenPass';
import type { SizedTargets } from '../../@types/SizedTargets';
import {
    BLUR_FRAME_BYTES,
    CHROMA_COARSE_BYTES,
    CHROMA_TARGET,
} from '../../mosaicOverlay.constants';
import { packBlurFrame } from '../../utils/packBlurFrame';
import { fullscreenPass } from './fullscreenPass';

/**
 * A chroma blur over a screen's display target, its texels weighed by the luminance target's saturation (spec C5,
 * C14): its row (the output binds it beside `target`) and four passes (`chromaPipelines`): the f × f box across into
 * a ⌈(phase + W)/f⌉ × H strip and down into `target`, the blur across into a second texture and down back into
 * `target`, rebuilt when the screen's targets or the frame's size change. The frame renderer runs `passes` only while
 * σ > 0. Starts on `screen` at 1 × 1, so `target` always exists.
 */
export function createChromaPasses(
    device: GPUDevice,
    [boxAcross, boxDown, across, down]: GPURenderPipeline[],
    screen: Pick<SizedTargets, 'display' | 'luminance'>,
) {
    const uniform = (size: number, label: string) =>
        device.createBuffer({
            label,
            size,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });
    const row = { buffer: uniform(BLUR_FRAME_BYTES, 'chroma-row') };
    const coarse = { buffer: uniform(CHROMA_COARSE_BYTES, 'chroma-coarse-row') };
    let source = screen;
    let passes: FullscreenPass[] = [];
    const texture = (size: number[], label: string) =>
        device.createTexture({
            label,
            size,
            format: CHROMA_TARGET.format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        });
    const build = (from: typeof screen, size: number[]) => {
        passes.forEach(({ target }) => target.destroy());
        const strip = texture([size[0], from.display.height], 'chroma-strip-target');
        const result = texture(size, 'chroma-target');
        const acrossTarget = texture(size, 'chroma-across-target');
        const sources = [coarse, from.display.createView(), from.luminance.createView()];
        passes = [
            fullscreenPass(device, boxAcross, sources, strip, 'chroma-box-across-group'),
            fullscreenPass(
                device,
                boxDown,
                [coarse, strip.createView()],
                result,
                'chroma-box-down-group',
            ),
            fullscreenPass(
                device,
                across,
                [row, result.createView()],
                acrossTarget,
                'chroma-across-group',
            ),
            fullscreenPass(
                device,
                down,
                [row, acrossTarget.createView()],
                result,
                'chroma-down-group',
            ),
        ];
        source = from;
    };
    build(screen, [1, 1]);
    return {
        row: row.buffer,
        get passes(): FullscreenPass[] {
            return passes;
        },
        get target(): GPUTexture {
            return passes[1].target;
        },
        /** Writes `frame`'s rows over `from`; true when the passes were rebuilt, so what binds `target` re-binds. */
        update(frame: ChromaFrame, from: typeof screen): boolean {
            device.queue.writeBuffer(row.buffer, 0, packBlurFrame(frame));
            device.queue.writeBuffer(
                coarse.buffer,
                0,
                new Float32Array([frame.factor, ...frame.phase, 0]),
            );
            const { width, height } = passes[1].target;
            const same = from.display === source.display && from.luminance === source.luminance;
            if (same && width === frame.size[0] && height === frame.size[1]) return false;
            build(from, frame.size);
            return true;
        },
    };
}
