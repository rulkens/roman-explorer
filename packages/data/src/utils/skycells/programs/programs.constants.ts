/** Skycells whose centres are this close join one field: 1.5 × the 4.6' (0.0767°) skycell, so diagonals touch. */
export const FIELD_LINK_DEG = 0.115;
/** A footprint grid is at most this many cells across, which keeps 1087's 29,892 skycells a few KB of path. */
export const FOOTPRINT_MAX_CELLS = 64;
/** The explorer view frames a field's diameter with this much room, and never zooms past MIN_FIELD_FOV_DEG. */
export const FOV_MARGIN = 1.2;
export const MIN_FIELD_FOV_DEG = 0.2;
/** Thumbnail filter preference, mid-band first: MAST stretches each thumbnail, and the middle bands look the most like the sky. */
export const THUMB_FILTER_ORDER = ['F158', 'F146', 'F129', 'F106', 'F184', 'F087', 'F213', 'F062'];
/** A title MAST shows on some rows of 1022 and 1063 instead of the real one. */
export const TITLE_PLACEHOLDER = 'WFI_IMAGING';
/** 1031's title holds an en dash read through the wrong encoding. */
export const MOJIBAKE_DASH = 'â??';
export const EN_DASH = '–';
/** `CAR-916.5: `, `CAR 141: `, `CAR171 - `, `CAR-094 `: the commissioning activity number opening a title. */
export const CAR_PREFIX = /^CAR[\s-]*(\d+(?:\.\d+)?)\s*[:-]?\s*/;
/** Decimals kept in the JSON: 4 on a coordinate (0.36"), 2 on an area in deg², 3 on a fov in degrees. */
export const COORD_DECIMALS = 4;
export const AREA_DECIMALS = 2;
export const FOV_DECIMALS = 3;
/** An L1/L2 fileSetName is `<visit>_<exposure>_<detector>_<element>`. */
export const VISIT_FIELD = 0;
export const EXPOSURE_FIELD = 1;
/** Joins `program_category` and `program_subcategory`: `COM · WFI`. */
export const CATEGORY_SEPARATOR = ' · ';
/** `YYYY-MM-DD` is the first ten characters of an `exposure_start_time`. */
export const DATE_LENGTH = 10;
