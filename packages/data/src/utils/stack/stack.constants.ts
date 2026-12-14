import type { VisitArray } from '../../@types/asdf/VisitArray';

/** Odd, so no column repeats; ~800 k samples of a 25 M px visit. */
export const SKY_MATCH_STRIDE = 31;
/** The shared samples a pair of input combinations needs: IQR ~0.13 MJy/sr (measured) → median error ~0.005. */
export const SKY_MATCH_MIN_SAMPLES = 1000;
/** Spreads (visit, input combination) into one number key; a combination id is a u16. */
export const NODE_KEY_BASE = 65536;
/**
 * px. In Orion 083m06x39y56 F158 a donor's residual near the chosen visit's coverage edge is biased up to
 * 0.07 MJy/sr and flat (±0.003) beyond 32 px. 4 px at L3, 1 px at L5.
 */
export const BLEND_MARGIN_PX = 32;
/**
 * Samples' worth of the tie between one visit's combinations (o_a − o_b = 0). Where only that visit links two
 * components the tie meets no other equation, so any weight sets one level for the visit; inside a component
 * it pulls a node by about Δ · weight / (its samples), under 1e-5 MJy/sr at 1000 samples.
 */
export const SKY_TIE_WEIGHT = 1e-3;
/** The blocks a stacked build reads of each visit; a one-visit build reads `SCIENCE_ARRAYS`. */
export const STACK_ARRAYS: readonly VisitArray[] = ['data', 'context', 'weight'];
/** The blocks a one-visit build reads: the science and the context its gains are divided out by. */
export const SCIENCE_ARRAYS: readonly VisitArray[] = ['data', 'context'];
