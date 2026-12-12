import type { OverlayView } from './OverlayView';

/** What the overlay needs from the sky view: a place for its canvas and the view to draw, read once per frame. */
export type OverlayHost = {
    insertCanvas(canvas: HTMLCanvasElement): void;
    readView(): OverlayView;
};
