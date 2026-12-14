/** Every chunk format: magic, then width, height, gutter as u32 LE, then width × height values LE. */
export const CHUNK_HEADER_BYTES = 16;
export const CHUNK_WIDTH_OFFSET = 4;
export const CHUNK_HEIGHT_OFFSET = 8;
export const CHUNK_GUTTER_OFFSET = 12;
/** f32 values: the edges file. */
export const F32_CHUNK_MAGIC = 'RXL1';
/** f16 values: level chunks on disk and on the wire. */
export const F16_CHUNK_MAGIC = 'RXH1';
/** u8 values: a level chunk's mask, in a file of its own so the RXH1 readers stay as they are. */
export const MASK_CHUNK_MAGIC = 'RXM1';
/** f16's largest finite value; a finite value past it is written as ±Infinity, never rounded down to it. */
export const F16_MAX = 65504;
