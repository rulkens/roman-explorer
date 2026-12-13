import type { WcsHeader } from './WcsHeader';

/**
 * One composed skycell ready for the sky: its colour preview and where it sits.
 * `image` is a MOSAIC_TILE_PX square PNG; `wcs` is the TAN header that places it.
 * `name` is the skycell's name.
 */
export type MosaicTile = { name: string; wcs: WcsHeader; image: Blob };
