import { OVERLAY_SELECTOR, SETTLE_FRAMES } from '../seamCheck.constants';

/**
 * The overlay's frame as RGBA (unpremultiplied). A WebGPU canvas keeps its image only until the frame is
 * presented (a later drawImage reads transparent), so `redraw` marks the overlay dirty and the copy is taken in
 * the next frame's rAF, after the overlay's own (its loop registers first, so it draws first).
 */
export async function readOverlay(redraw: () => void): Promise<ImageData> {
    for (let i = 0; i < SETTLE_FRAMES; i++) await new Promise(requestAnimationFrame);
    const canvas = document.querySelector<HTMLCanvasElement>(OVERLAY_SELECTOR);
    if (!canvas) throw new Error(`no overlay canvas (${OVERLAY_SELECTOR})`);
    const copy = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d')!;
    redraw();
    return new Promise((resolve) =>
        requestAnimationFrame(() => {
            copy.drawImage(canvas, 0, 0);
            resolve(copy.getImageData(0, 0, canvas.width, canvas.height));
        }),
    );
}
