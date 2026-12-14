import type { PixelWindow } from '../../../@types/overlay/frame/PixelWindow';
import type { GpuContext } from '../../../@types/overlay/GpuContext';
import type { OverlayHost } from '../../../@types/overlay/OverlayHost';
import { devicePx } from '../../../utils/display/frame/devicePx';
import type { createOverlayRenderer } from '../../mosaicOverlay/createOverlayRenderer';
import type { OverlayState } from '../@types/OverlayState';

/**
 * A requestAnimationFrame loop that reads `host.readView()` and has `renderer` redraw the canvas only when the view
 * moved or `state.dirty`. Started after Aladin's own loop (the overlay is created after `A.aladin()`), so it runs
 * after Aladin's frame and never lags it (ADR 0001). Each tick then polls the renderer's histogram readback, which
 * recounts the drawn frame at its own cadence. Returns `stop`.
 */
export function startFrameLoop(
    { context, canvas }: GpuContext,
    host: OverlayHost,
    state: OverlayState,
    renderer: ReturnType<typeof createOverlayRenderer>,
): () => void {
    let drawn = '';

    function draw(): void {
        const view = host.readView();
        const signature = JSON.stringify(view);
        if (!state.dirty && signature === drawn) return;
        // The whole frame: the canvas holds all of it.
        const whole: PixelWindow = { origin: [0, 0], size: devicePx(view) };
        const [width, height] = whole.size;
        if (width === 0 || height === 0) return;
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            canvas.style.width = `${view.size[0]}px`;
            canvas.style.height = `${view.size[1]}px`;
        }
        const { scene, display, opacity, inspect } = state;
        renderer.render(
            scene,
            { view, window: whole, display, opacity, inspect },
            context.getCurrentTexture(),
        );
        state.dirty = false;
        drawn = signature;
    }

    let frame = 0;
    const tick = () => {
        frame = requestAnimationFrame(tick);
        draw();
        renderer.poll(performance.now());
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
}
