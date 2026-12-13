/**
 * A coadd's robust sky σ (MJy/sr) per pyramid level, on a fixed `cells × cells` grid.
 * `levels[k]` is row-major, with row 0 at the level's array row 0.
 * null marks a cell with too few finite pixels; JSON would turn NaN into null anyway,
 * so null is the stored value, never NaN or 0.
 */
export type SigmaGrid = { cells: number; levels: (number | null)[][] };
