import { SKY_MATCH_STRIDE } from '../stack.constants';
import table from '../../../../detectorGains.json' with { type: 'json' };
import type { DetectorGains } from '../../../@types/gains/DetectorGains';

/** The one home of the committed table: the build reads its gains, the manifest its id. */
export const DETECTOR_GAINS: DetectorGains = table;
/** An input file name: program (the 5 digits after `r`), detector, filter. */
export const GAIN_MEMBER_PATTERN = /^r(\d{5})\d+_\d+_(wfi\d+)_(f\d+)_cal\.asdf$/i;

/** Bin edges (MJy/sr) on a pair's sample mean (a+b)/2: the lever arm the ratio is read over. First guesses. */
export const GAIN_BIN_EDGES = [0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512];
/** A bin with fewer samples is dropped; its median is too noisy to weigh. */
export const GAIN_BIN_MIN_SAMPLES = 30;
export const GAIN_MIN_BINS = 3;
/** The used bins' b medians must span this factor (max / min, two octave bins), or no brightness lever tells scale from offset. */
export const GAIN_MIN_LEVER = 4;
/**
 * A pair's per-bin ln ratios may scatter this much (1.4826 · MAD): a gain is one scale at every
 * brightness. F106 WFI03 / WFI04 ran from 0.18 to 0.31 across bins, a non-linear a(b), not a gain.
 */
export const GAIN_MAX_SCATTER = 0.02;
/** A gain past this in |ln| (about ×0.86…×1.16) is not a detector gain; it rejects edges and halts the solve. */
export const GAIN_MAX_LOG_RATIO = 0.15;
export const GAIN_MIN_SHARED = 1000;

/** What a measurement depends on, written at the top of each observations file: files measured with different values never mix. */
export const GAIN_MEASURE_CONSTANTS = {
    GAIN_BIN_EDGES,
    GAIN_BIN_MIN_SAMPLES,
    GAIN_MIN_BINS,
    GAIN_MIN_LEVER,
    GAIN_MAX_SCATTER,
    GAIN_MAX_LOG_RATIO,
    GAIN_MIN_SHARED,
    SKY_MATCH_STRIDE,
};
