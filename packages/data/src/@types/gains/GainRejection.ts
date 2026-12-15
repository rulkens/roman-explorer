/**
 * Why `pairRatio` refused a pair as a gain edge: too few bins, too short a brightness lever,
 * a slope or offset-subtracted median ≤ 0, per-bin ratios that scatter (not one scale),
 * or a ratio too far from 1 to be a gain.
 */
export type GainRejection = { reason: 'bins' | 'lever' | 'slope' | 'scatter' | 'ratio' };
