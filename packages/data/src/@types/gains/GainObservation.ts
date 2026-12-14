/**
 * One measured edge: ln g_a − ln g_b = d between gain keys, weighted by w.
 * The line `measure-gains` writes and `solve-gains` reads.
 */
export type GainObservation = { a: string; b: string; d: number; w: number };
