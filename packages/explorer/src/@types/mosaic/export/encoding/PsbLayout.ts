import type { Placement } from './Placement';

/**
 * A PSB's byte map for one stack and frame: everything but the pixel samples, and where those go.
 * `fixed` covers every non-sample byte: header to the last layer record, each channel's compression
 * word, each pixel layer's −1 channel (all PackBits), the `Lr16` pad, the merged image's compression word.
 * `planes` maps a pixel layer's name (a stage name; fills have none) to where row 0 of each of its colour channels
 * starts.
 * `merged` is R, G, B of the merged image.
 * `size` is the whole file in bytes.
 */
export type PsbLayout = {
    fixed: Placement[];
    planes: Record<string, number[]>;
    merged: number[];
    size: number;
};
