import type { ColourMode } from '../ColourMode';

/**
 * Recipe step that colours each mixed filter's layer, by one of the `ColourMode`s.
 * A colour map stored without its `map` gets 'afmhot' when a recipe file is parsed.
 */
export type ColourStep = { kind: 'colour' } & ColourMode;
