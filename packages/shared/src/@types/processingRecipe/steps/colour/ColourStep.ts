import type { ColourMode } from '../../ColourMode';

/**
 * ProcessingRecipe step that colours each mixed filter's layer, by one of the `ColourMode`s.
 * A colour map stored without its `map` gets 'afmhot' when a processing recipe file is parsed.
 */
export type ColourStep = { kind: 'colour' } & ColourMode;
