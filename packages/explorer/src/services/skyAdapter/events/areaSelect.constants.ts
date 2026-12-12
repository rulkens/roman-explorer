// Aladin gives a screen-pixel rectangle; this many samples per edge follow its curved sky outline.
export const EDGE_SAMPLES_PER_SIDE = 4;
// A press that wobbles by a pixel or two is still a click; a box needs to be at least this big on a side.
export const MIN_BOX_PX = 4;
// Aladin's top canvas, which takes the pointer: the cursor is set on it, and only a Shift-press on it arms the selector.
export const CANVAS_SELECTOR = '.aladin-catalogCanvas';
