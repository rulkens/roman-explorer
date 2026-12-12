import type { WcsHeader } from './WcsHeader';

/** One composed skycell ready for the sky: `image` is its PNG, `wcs` places it. */
export type MosaicTile = { name: string; wcs: WcsHeader; image: Blob };
