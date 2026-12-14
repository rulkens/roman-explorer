import table from '../../../../detectorGains.json' with { type: 'json' };
import type { DetectorGains } from '../../../@types/gains/DetectorGains';

/** The one home of the committed table: the build reads its gains, the manifest its id. */
export const DETECTOR_GAINS: DetectorGains = table;
/** An input file name: program (the 5 digits after `r`), detector, filter. */
export const GAIN_MEMBER_PATTERN = /^r(\d{5})\d+_\d+_(wfi\d+)_(f\d+)_cal\.asdf$/i;
