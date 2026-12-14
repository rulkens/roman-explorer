import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A field's sky footprint as a filled-cell raster, ready to drop into an SVG.
 * `size` is the grid's [columns, rows]; the SVG's viewBox is `0 0 columns rows`.
 * `path` is SVG path data in grid units: one `M x y h n v1 h-n z` run per row of filled cells.
 * North is up and east is left, as on the sky.
 */
export type Footprint = { size: Vec2; path: string };
