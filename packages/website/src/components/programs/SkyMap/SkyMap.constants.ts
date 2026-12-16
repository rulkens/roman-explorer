/** Map units (Mollweide x in ±2√2, y in ±√2) to SVG user units: the map is 962 × 481 units. */
export const SKY_MAP_SCALE = 170;
/** A field's dot, in user units: about 0.5% of the map's width. */
export const DOT_RADIUS = 4.5;
/** Parallels drawn as guides, degrees of declination. */
export const PARALLELS = [-60, -30, 0, 30, 60];
/** RA just short of 180°, where a parallel meets the map's edge (180° itself folds to the left edge). */
export const EDGE_RA = 180.0001;
/** The meridian ellipse through RA 90° and 270°: half the outline's width. */
export const MERIDIAN_RATIO = 0.5;
