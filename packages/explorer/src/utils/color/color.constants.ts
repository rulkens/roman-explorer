import type { PaletteEntry } from '../../@types/color/PaletteEntry';

/** The wavelength triple that reads as natural colour, the default mix wherever all three are observed. */
export const DEFAULT_MIX_FILTERS = ['F106', 'F129', 'F158'];

/** Hue of the shortest-wavelength filter; the longest is 0° (red), so the mix runs blue to red. */
export const SHORTEST_FILTER_HUE_DEGREES = 240;

/** The six hues a person can pick for a filter, in menu order. */
export const MIX_PALETTE: PaletteEntry[] = [
    { label: 'Red', color: [1, 0, 0] },
    { label: 'Yellow', color: [1, 1, 0] },
    { label: 'Green', color: [0, 1, 0] },
    { label: 'Cyan', color: [0, 1, 1] },
    { label: 'Blue', color: [0, 0, 1] },
    { label: 'Magenta', color: [1, 0, 1] },
];
