/**
 * How the colour step colours the mixed filters.
 * `hues`: each mix entry's colour, else a hue spread over the mix.
 * `colormap` ignores entry colours: every filter weighs the same, and `map` colours their mean.
 * A colour map needs the combine step on 'add' and no luminance step (`parseProcessingRecipe` rejects both).
 */
export type ColourMode = { mode: 'hues' } | { mode: 'colormap'; map: 'afmhot' | 'grey' };
