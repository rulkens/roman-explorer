/**
 * Last processing recipe step: how the finished image sits on the sky map.
 * `gain` scales brightness; `opacity` (0–1) blends it over Aladin.
 */
export type DisplayStep = { kind: 'display'; gain: number; opacity: number };
