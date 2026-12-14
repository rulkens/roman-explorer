import type { VisitArray } from '../../@types/asdf/VisitArray';
import type { BuildLogger } from '../../@types/devServer/BuildLogger';
import type { VisitBlocks } from '../../@types/stack/VisitBlocks';
import { BLOCK_PREAMBLE_BYTES } from '../../utils/asdf/asdf.constants';
import { decodeLz4Chunks } from '../../utils/asdf/decodeLz4Chunks';
import { parseBlockHeader } from '../../utils/asdf/parseBlockHeader';
import { SOURCE_COMPRESSION } from '../levels/levels.constants';
import { blockMd5 } from '../levels/blockMd5';

/** Checks the block's MD5 (a block without one only logs) and lz4-decodes it: little-endian raw bytes. */
export function decodeVisitBlock(
    visit: VisitBlocks,
    array: VisitArray,
    logger: BuildLogger,
): Uint8Array {
    const { fileSetName } = visit.coadd;
    const index = visit.tree.blocks[array];
    const bytes = visit.bytes[array];
    if (!bytes) throw new Error(`${fileSetName}: ${array} block was not read`);
    const header = parseBlockHeader(bytes);
    if (header.compression !== SOURCE_COMPRESSION)
        throw new Error(`${fileSetName}: ${array} block is '${header.compression}', not lz4`);
    const from = BLOCK_PREAMBLE_BYTES + header.headerSize;
    const used = bytes.subarray(from, from + header.usedSize);
    if (!header.checksum) logger.warn(`levels: ${fileSetName} block ${index} has no checksum`);
    else {
        const expected = Buffer.from(header.checksum).toString('hex');
        const actual = blockMd5(used);
        if (actual !== expected)
            throw new Error(
                `${fileSetName}: block ${index} MD5 mismatch (header ${expected}, read ${actual}); the download is corrupt`,
            );
    }
    const [rows, cols] = visit.tree.shape;
    const planes = array === 'context' ? visit.tree.contextPlanes : 1;
    // f32 data and weight, u32 context: four bytes a value either way.
    return decodeLz4Chunks(used, planes * rows * cols * Float32Array.BYTES_PER_ELEMENT);
}
