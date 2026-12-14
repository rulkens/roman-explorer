/**
 * One enclosed hole in a coadd's source: a 4-connected run of NaN pixels that touches no image edge.
 * `pixels` and `rim` are indices into the image's row-major data.
 * `rim` holds each finite 4-neighbour once; it is empty when every neighbour is ±Infinity.
 */
export type Island = { pixels: number[]; rim: number[] };
