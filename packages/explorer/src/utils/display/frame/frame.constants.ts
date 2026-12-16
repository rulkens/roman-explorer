import type { ChromaFrame } from '../../../@types/overlay/frame/ChromaFrame';

/** The base view's pixel is at most σ / LOCAL_CONTRAST_TAPS, so the Gaussian spans enough taps to stay smooth... */
export const LOCAL_CONTRAST_TAPS = 4;
/** ...and at least LOCAL_CONTRAST_MIN_PX screen pixels, so the base never costs more than a quarter of the screen. */
export const LOCAL_CONTRAST_MIN_PX = 2;
/** The base view extends this many σ past every screen edge, and the blur reaches as far: an edge pixel's base is
 * real sky, never a clamp. */
export const LOCAL_CONTRAST_PAD_SIGMAS = 3;
/** The base view's size rounds up to a multiple of this many base pixels, so its targets are rebuilt once every few
 * dozen zoom frames rather than on each one; the pad grows by at most half of it per side. */
export const LOCAL_CONTRAST_SIZE_STEP = 64;
export const ARCSEC_PER_DEG = 3600;
/** A chroma blur's σ in target texels at most: the target coarsens past it, so a pass takes at most 13 taps. */
export const CHROMA_SIGMA_MAX_PX = 2;
/** The chroma frame at radius 0: σ 0 runs no passes; a 1 × 1 target still gives the output something to bind. */
export const CHROMA_FRAME_OFF: ChromaFrame = {
    uvScale: [0, 0],
    uvOffset: [0, 0],
    sigmaPx: 0,
    size: [1, 1],
    factor: 1,
    phase: [0, 0],
};
/** The fill blur's radius: a pixel missing some colour groups takes its hue from confident pixels this far around. */
export const COVERAGE_FILL_ARCSEC = 20;
/** Confidence ramps from 0 at COVERAGE_LOW to 1 at COVERAGE_FULL of the mix's colour weight (half-float slack below 1). */
export const COVERAGE_LOW = 0.5;
export const COVERAGE_FULL = 0.99;
