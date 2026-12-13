/**
 * One of the four border strips of a source image that `cutEdges` keeps.
 * `x` strips run along the first or last columns, `y` strips along the first or last rows.
 * Its index in `EDGE_SIDES` is its row block in the edges file.
 */
export type EdgeSide = 'xLow' | 'xHigh' | 'yLow' | 'yHigh';
