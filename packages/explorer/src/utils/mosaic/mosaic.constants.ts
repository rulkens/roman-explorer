import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

// More tiles than this and 64 textures of 540 px each stop being a quick colour preview.
export const MAX_MOSAIC_SKYCELLS = 64;
// Float levels stream for this many cells at most; up to MAX_MOSAIC_SKYCELLS more show previews only.
export const MAX_FLOAT_SKYCELLS = 16;
// Previews are 1080 px; at half size a preview is 1.2 MB of r32float, so 64 cells x 3 filters stay near 220 MB.
export const PREVIEW_GREY_PX = 540;
// `previewValue` is on the byte scale; the overlay's preview texture is 0-1.
export const PREVIEW_VALUE_MAX = 255;
// Previews are 1080 px; decoding at half size keeps 64 tiles near 75 MB of textures instead of ~300 MB.
export const MOSAIC_TILE_PX = 540;
/**
 * Where each s_region corner sits in the preview, as fractions of the image in FITS pixel
 * order (x right, y UP from the bottom edge). s_region runs east-south, east-north,
 * west-north, west-south, and previews are drawn north up, east left, so that is
 * bottom-left, top-left, top-right, bottom-right. Settled by laying NGC 2862's preview on
 * DSS in Aladin: the galaxy continued across the tile edge only in this order.
 */
export const PREVIEW_CORNER_ORDER: Vec2[] = [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 0],
];
// Previews fetched and decoded at once; more only queues behind the browser's connection limit.
export const MOSAIC_CONCURRENCY = 6;
// Tiles handed to Aladin per call: each image layer costs a texture upload, so the UI breathes between batches.
export const MOSAIC_BATCH = 8;
// Previews kept (64 tiles x the default mix's 3 filters) so a mix change refetches only what is new. A count, not
// bytes: full, each is ~2.2 MB of PNG, so ~420 MB held for the session. Eviction is oldest-first; a hit does not refresh.
// Over three filters across a large area it cycles, so big mixes refetch until float-tiles' GPU mix replaces the CPU compose.
export const PREVIEW_CACHE_LIMIT = 192;
// MAST paints pixels with no data flat opaque white; `noDataMask` reads white joined to the edge as no data (NaN in
// `previewGrey`, transparent on the GPU) and keeps white star cores the data encloses. The exact match needs a
// lossless image: MAST's previews are PNG.
export const NODATA_BYTE = 255;
