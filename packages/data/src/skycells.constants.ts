import type { VisitRule } from './@types/skycells/visits/VisitRule';
import type { VisitRuleName } from './@types/skycells/visits/VisitRuleName';
import { latestVisit } from './utils/skycells/latestVisit';
import { longestExposure } from './utils/skycells/longestExposure';

/** HEALPix order of a skycell's `hp`: a 6.9' pixel, larger than the 4.6' skycell. nside = 2 ** HP_ORDER. */
export const HP_ORDER = 9;
/** Radians per degree. */
export const DEG = Math.PI / 180;
/** `productLevel` of an L3 (mosaic) coadd in a MAST row; the only level that has a skycell footprint. */
export const L3_PRODUCT_LEVEL = '3, 4';
/** Decimal places kept on a corner, as a multiplier: 1e-6 degrees is 3.6 mas, far under a pixel. */
export const CORNER_PRECISION = 1e6;
/** First token of a MAST `s_region` polygon, and the fewest numbers one holds (3 vertices). */
export const REGION_KEYWORD = 'POLYGON';
export const MIN_REGION_NUMBERS = 6;
/** Position of the skycell name in a `_`-separated fileSetName. */
export const FILE_SET_SKYCELL_FIELD = 3;
/** HEALPix order of the coverage map: 1.7' pixels, about a third of a 4.6' skycell, so edges follow its footprint. */
export const COVERAGE_ORDER = 11;
/** How each skycell × filter's visits are ranked, best first, and whether they stack; a region's `visit` names the rule. */
export const VISIT_RULES: Record<VisitRuleName, VisitRule> = {
    deepest: { order: longestExposure, stacks: true },
    latest: { order: latestVisit, stacks: false },
};
/** The rule outside every region, and in a region that names none. */
export const DEFAULT_VISIT_RULE: VisitRuleName = 'deepest';
/** CLI flag that selects a shard of a build: `--shard=<k>/<n>` (`parseShard`). */
export const SHARD_FLAG = '--shard=';
