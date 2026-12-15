/**
 * One equation x_a − x_b = d between nodes `a` and `b`, weighted by `w`. No unit: the caller
 * decides what x and d measure.
 */
export type DifferenceEdge = { a: number; b: number; w: number; d: number };
