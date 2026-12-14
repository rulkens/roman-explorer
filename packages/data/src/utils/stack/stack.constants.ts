/** Inputs per context plane: input `i` is bit `i % 32` of plane `Math.floor(i / 32)`. */
export const CONTEXT_PLANE_BITS = 32;
/** Odd, so no column repeats; ~800 k samples of a 25 M px visit. */
export const SKY_MATCH_STRIDE = 31;
/** The shared samples a pair of inputs needs: IQR ~0.13 MJy/sr (measured) → median error ~0.005. */
export const SKY_MATCH_MIN_SAMPLES = 1000;
/** Spreads (visit, input) into one number key; an input index is a u16. */
export const NODE_KEY_BASE = 65536;
