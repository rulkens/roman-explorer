/**
 * One skycell's input to the coverage map.
 * `pixels` are the NESTED HEALPix pixels it fills.
 * `filters` are the distinct filter names it was observed in.
 */
export type PixelFilters = { pixels: number[]; filters: string[] };
