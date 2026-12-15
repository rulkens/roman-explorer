import type { Placement } from './Placement';

/**
 * A PSB's byte map for one stack and frame: everything but the pixel samples, and where those go.
 * `fixed` covers every non-sample byte: header to the last layer record, each channel's compression
 * word, the merged image's compression word.
 * `planes` maps a pixel layer's name (a stage name; fills have none) to where row 0 of each of its colour channels
 * starts; `opaque` to where row 0 of its transparency channel starts, written all-opaque beside its bands.
 * `merged` is R, G, B of the merged image.
 * `size` is the whole file in bytes.
 */
export type PsbLayout = {
    fixed: Placement[];
    planes: Record<string, number[]>;
    opaque: Record<string, number>;
    merged: number[];
    size: number;
};
