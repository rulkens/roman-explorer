/**
 * The name of a rule that ranks a skycell × filter's visits and says whether they stack.
 * A region's `visit` names one; the keys of `VISIT_RULES`. `deepest` was `longestExposure`: the same order, now stacked.
 */
export type VisitRuleName = 'deepest' | 'latest';
