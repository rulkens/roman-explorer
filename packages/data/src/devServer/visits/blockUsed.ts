import type { VisitArray } from '../../@types/asdf/VisitArray';
import type { VisitBlocks } from '../../@types/stack/VisitBlocks';
import { BLOCK_PREAMBLE_BYTES } from '../../utils/asdf/asdf.constants';
import { parseBlockHeader } from '../../utils/asdf/parseBlockHeader';
import { SOURCE_COMPRESSION } from '../levels/levels.constants';

/** The block's header and its used (compressed) bytes, past the header; throws unless it was read and is lz4. */
export function blockUsed(visit: VisitBlocks, array: VisitArray) {
    const { fileSetName } = visit.coadd;
    const bytes = visit.bytes[array];
    if (!bytes) throw new Error(`${fileSetName}: ${array} block was not read`);
    const header = parseBlockHeader(bytes);
    if (header.compression !== SOURCE_COMPRESSION)
        throw new Error(`${fileSetName}: ${array} block is '${header.compression}', not lz4`);
    const from = BLOCK_PREAMBLE_BYTES + header.headerSize;
    return { header, used: bytes.subarray(from, from + header.usedSize) };
}
