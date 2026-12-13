/**
 * The sky level (MJy/sr) at `nodes × nodes` points of one level, row-major from array row 0: node (i, j) sits
 * on the pixel corner (j, i) × level side / (nodes − 1). Null marks a node with too few finite pixels.
 */
export type SkyGrid = { nodes: number; level: number; values: (number | null)[] };
