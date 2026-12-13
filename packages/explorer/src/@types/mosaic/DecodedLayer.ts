import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { RgbaImage } from './RgbaImage';

/**
 * One coadd's grey quick-look preview, decoded to pixels, with the colour it adds to its tile.
 * `color` is RGB weights, 0–1 per channel.
 * Every layer of a tile is decoded at MOSAIC_TILE_PX square: the mix assumes equal sizes.
 */
export type DecodedLayer = { readonly image: RgbaImage; readonly color: Vec3 };
