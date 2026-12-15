import { SKY_MATCH_STRIDE } from '../stack.constants';
import table from '../../../../detectorGains.json' with { type: 'json' };
import type { DetectorGains } from '../../../@types/gains/DetectorGains';

/** The one home of the committed table: the build reads its gains, the manifest its id. */
export const DETECTOR_GAINS: DetectorGains = table;
/** An input file name: program (the 5 digits after `r`), detector, filter. */
export const GAIN_MEMBER_PATTERN = /^r(\d{5})\d+_\d+_(wfi\d+)_(f\d+)_cal\.asdf$/i;

/** Bin edges (MJy/sr) on a pair's sample mean (a+b)/2: the lever arm the ratio is read over. First guesses. */
export const GAIN_BIN_EDGES = [0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512];
/** A bin with fewer samples is dropped; its median's error is carried, so a small bin only weighs less. */
export const GAIN_BIN_MIN_SAMPLES = 10;
export const GAIN_MIN_SHARED = 1000;
/** A key pair's contributing bins must span this factor in x (max / min, two octave bins), or no brightness lever tells scale from offset. */
export const GAIN_MIN_LEVER = 4;
/**
 * Relative systematic error added to each bin's y in the pooled fit: registration and PSF differences
 * make "one scale" true only to about 1%, so a bin of thousands of samples cannot claim less.
 */
export const GAIN_BIN_FLOOR = 0.01;
/** Refits of the pooled slope after the first, each weighting the x errors by the last slope. */
export const GAIN_REFITS = 2;
/**
 * A pooled fit's reduced χ² may reach this, after the floor: past it the bins are not one scale.
 * F106 WFI03 / WFI04 ran from a/b 0.31 to 0.18 across bins, a non-linear a(b), not a gain. A first guess.
 */
export const GAIN_MAX_CHI2 = 3;
/** A gain past this in |ln| (about ×0.86…×1.16) is not a detector gain: it rejects a key pair, and drops a solved group whole. */
export const GAIN_MAX_LOG_RATIO = 0.15;
/**
 * Folds of the held-out check that measures the edges' overdispersion: each solve keeps 90% of the
 * edges, so a held-out edge's keys stay connected and its predicted ratio is nearly as sure as a full solve's.
 */
export const GAIN_CV_FOLDS = 10;

/** What a measurement depends on, written at the top of each observations file: files measured with different values never mix. */
export const GAIN_MEASURE_CONSTANTS = {
    GAIN_BIN_EDGES,
    GAIN_BIN_MIN_SAMPLES,
    GAIN_MIN_SHARED,
    SKY_MATCH_STRIDE,
};
