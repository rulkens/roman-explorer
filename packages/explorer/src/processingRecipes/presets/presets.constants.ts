import fixedHues from './fixed-hues.json';
import mastLike from './mast-like.json';
import nasaAbell3128 from './nasa-abell-3128.json';
import nasaCarina from './nasa-carina.json';
import nasaFornaxA from './nasa-fornax-a.json';
import nasaGalacticCentre from './nasa-galactic-centre.json';
import orionApprox from './orion-approx.json';
import spreadHues from './spread-hues.json';

/**
 * Raw preset JSON, parsed by `parseProcessingRecipe` at load: the files are the persisted format. The NASA presets' mixes
 * carry the filter → colour maps NASA published with each Roman image: Carina from the STScI release page and
 * Galactic Centre from the NASA image asset page, both stated there; Abell 3128 and Fornax A from search-engine
 * extracts of NASA's pages, so a filter may be off. Their numbers are tuned side by side with NASA's images; they
 * soften at noise, so `softness` only draws where no σ exists (previews only) and is set to match that sky.
 * Orion (approx.) has no published map: hues and numbers are by eye against NASA's release image, with F146 left out
 * as NASA dropped one filter there. Its nebula sits thousands of σ above the sky, so it softens at a fixed level.
 */
export const PRESET_PROCESSING_RECIPES: unknown[] = [
    spreadHues,
    fixedHues,
    nasaCarina,
    nasaGalacticCentre,
    nasaAbell3128,
    nasaFornaxA,
    orionApprox,
    mastLike,
];
