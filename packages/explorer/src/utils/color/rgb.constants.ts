/** The long-to-short wavelength triple that reads as natural colour, used whenever all three are observed. */
export const PREFERRED_RGB = { r: 'F158', g: 'F129', b: 'F106' } as const;

/** Nothing to pick from: the area panel shows a message instead of controls. */
export const NO_RGB = { r: '', g: '', b: '' } as const;

/** Hue of the shortest-wavelength filter; the longest is 0° (red), so the chart reads blue to red. */
export const SHORTEST_FILTER_HUE_DEGREES = 240;
