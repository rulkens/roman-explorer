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
/** Fewer bins than this give no slope, only a point. */
export const GAIN_MIN_BINS = 3;
/** The bins' medians must spread over this fraction of their squared magnitude, or the slope is rounding noise. */
export const GAIN_MIN_LEVER = 1e-12;
/** A detector pair sharing fewer samples than this is not measured. */
export const GAIN_MIN_SHARED = 1000;

/** What a measurement depends on, written at the top of each observations file: files measured with different values never mix. */
export const GAIN_MEASURE_CONSTANTS = {
    GAIN_BIN_EDGES,
    GAIN_BIN_MIN_SAMPLES,
    GAIN_MIN_BINS,
    GAIN_MIN_SHARED,
    SKY_MATCH_STRIDE,
};
