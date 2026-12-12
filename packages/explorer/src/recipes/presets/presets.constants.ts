import fixedHues from './fixed-hues.json';
import mastLike from './mast-like.json';
import nasaCarina from './nasa-carina.json';
import spreadHues from './spread-hues.json';

/** Raw preset JSON, parsed by `parseRecipe` at load: the files are the persisted format. */
export const PRESET_RECIPES: unknown[] = [spreadHues, fixedHues, nasaCarina, mastLike];
