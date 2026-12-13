/**
 * How the mosaic on the sky is drawn, as opposed to which tiles it holds.
 * Changing it never rebuilds a tile.
 * `opacity` (0–1) blends the mosaic over Aladin.
 */
export type MosaicDisplay = { opacity: number };
