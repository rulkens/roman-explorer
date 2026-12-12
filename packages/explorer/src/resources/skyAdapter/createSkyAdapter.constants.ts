export const BACKDROP_SURVEY = 'CDS/P/DSS2/color';
export const SKY_PROJECTION = 'AIT';
export const INITIAL_FOV_DEG = 360;
export const OUTLINE_LINE_WIDTH = 1;
export const HIGHLIGHT_COLOR = '#ffffff';
export const HIGHLIGHT_LINE_WIDTH = 3;
export const HIGHLIGHT_OVERLAY_NAME = 'selection';
export const OUTLINE_OVERLAY_PREFIX = 'outlines';
// Above this field of view 49k polygons stall the 2D overlay (about 6x baseline frame time at 60 deg),
// so tile centres are drawn instead; below it polygons are cheap.
export const POLYGON_MAX_FOV_DEG = 20;
export const CENTRE_SOURCE_SIZE = 4;
export const CENTRE_CATALOG_PREFIX = 'centres';
