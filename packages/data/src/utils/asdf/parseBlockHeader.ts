import type { BlockHeader } from '../../@types/asdf/BlockHeader';
import {
    BLOCK_ALLOCATED_OFFSET,
    BLOCK_CHECKSUM_BYTES,
    BLOCK_CHECKSUM_OFFSET,
    BLOCK_COMPRESSION_BYTES,
    BLOCK_COMPRESSION_OFFSET,
    BLOCK_DATA_SIZE_OFFSET,
    BLOCK_FLAGS_OFFSET,
    BLOCK_HEADER_SIZE_OFFSET,
    BLOCK_MAGIC,
    BLOCK_USED_OFFSET,
} from './asdf.constants';

/** Reads an ASDF block header (big-endian); `bytes` start at the block magic. */
export function parseBlockHeader(bytes: Uint8Array): BlockHeader {
    if (!BLOCK_MAGIC.every((b, i) => bytes[i] === b))
        throw new Error('Not an ASDF block: bad magic');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const compression = new TextDecoder('latin1')
        .decode(
            bytes.subarray(
                BLOCK_COMPRESSION_OFFSET,
                BLOCK_COMPRESSION_OFFSET + BLOCK_COMPRESSION_BYTES,
            ),
        )
        .replace(/\0+$/, '');
    // A copy, so the header never pins the block it was read from.
    const checksum = bytes.slice(
        BLOCK_CHECKSUM_OFFSET,
        BLOCK_CHECKSUM_OFFSET + BLOCK_CHECKSUM_BYTES,
    );
    return {
        headerSize: view.getUint16(BLOCK_HEADER_SIZE_OFFSET),
        flags: view.getUint32(BLOCK_FLAGS_OFFSET),
        compression,
        allocatedSize: Number(view.getBigUint64(BLOCK_ALLOCATED_OFFSET)),
        usedSize: Number(view.getBigUint64(BLOCK_USED_OFFSET)),
        dataSize: Number(view.getBigUint64(BLOCK_DATA_SIZE_OFFSET)),
        checksum: checksum.some((b) => b !== 0) ? checksum : null,
    };
}
