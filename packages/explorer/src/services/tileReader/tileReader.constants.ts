/** Float output, so an export's 16-bit samples quantise the renderer's own values, not 8-bit canvas bytes. */
export const TILE_READER_FORMAT: GPUTextureFormat = 'rgba32float';
/** One rgba32float texel. */
export const TILE_READER_TEXEL_BYTES = 16;
/** `copyTextureToBuffer` needs rows padded to 256 bytes. */
export const TILE_READER_ROW_ALIGN_BYTES = 256;
