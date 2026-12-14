import type { VisitArray } from '../../@types/asdf/VisitArray';

/** `\xd3BLK`: every ASDF block starts with it. */
export const BLOCK_MAGIC = [0xd3, 0x42, 0x4c, 0x4b];
export const BLOCK_INDEX_MARKER = '#ASDF BLOCK INDEX';
/** Bytes from the block start to the data: magic (4) + header-size field (2), then `headerSize` more. */
export const BLOCK_PREAMBLE_BYTES = 6;
export const BLOCK_HEADER_SIZE_OFFSET = 4;
export const BLOCK_FLAGS_OFFSET = 6;
export const BLOCK_COMPRESSION_OFFSET = 10;
export const BLOCK_COMPRESSION_BYTES = 4;
export const BLOCK_ALLOCATED_OFFSET = 14;
export const BLOCK_USED_OFFSET = 22;
export const BLOCK_DATA_SIZE_OFFSET = 30;
export const BLOCK_CHECKSUM_OFFSET = 38;
export const BLOCK_CHECKSUM_BYTES = 16;
/** Each lz4 chunk opens with its length (u32 BE, counting the raw-size field) and the raw size (u32 LE). */
export const LZ4_CHUNK_LENGTH_BYTES = 4;
export const LZ4_CHUNK_RAW_SIZE_BYTES = 4;
/** A nibble of 15 means "extended by following bytes until one is below 255". */
export const LZ4_NIBBLE_MAX = 15;
export const LZ4_EXTENSION_MAX = 255;
export const LZ4_MIN_MATCH = 4;

/** A YAML float token, used by the targeted tree extraction. */
export const YAML_NUMBER = '[-+0-9.eE]+';
/** Each array's `datatype` and the byte order that the lz4 decode and the build assume. */
export const VISIT_ARRAY_DATATYPES: Record<VisitArray, string> = {
    data: 'float32',
    weight: 'float32',
    context: 'uint32',
};
export const VISIT_ARRAY_BYTEORDER = 'little';
