import type { OverlayView } from './OverlayView';

/**
 * The sky view's side of the WebGPU overlay: a place for its canvas and the view to draw.
 * The overlay's frame loop calls `readView` once per frame.
 */
export type OverlayHost = {
    insertCanvas(canvas: HTMLCanvasElement): void;
    readView(): OverlayView;
};
