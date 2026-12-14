/** log2 of an exact power-of-two pixel ratio can land a hair under the integer; this keeps it on it. */
export const LEVEL_LOG2_EPSILON = 1e-9;

/** Words and units of a Prepare ring's tip (`prepTipText`). */
export const PREP_TIP_WAITING = 'Waiting';
export const PREP_TIP_FAILED = 'failed';
export const PREP_TIP_MB = 'MB';
export const PREP_TIP_SO_FAR = 'so far';
export const PREP_TIP_SEPARATOR = ' · ';
export const BYTES_PER_MB = 1e6;
/** Below this many MB one decimal still says something; from it up, whole MB. */
export const MB_WHOLE_FROM = 10;
