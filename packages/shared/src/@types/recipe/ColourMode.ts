/** `hues`: each mix entry's colour, else a hue spread over the mix; `colormap` ignores entry colours. */
export type ColourMode = { mode: 'hues' } | { mode: 'colormap'; map: 'afmhot' | 'grey' };
