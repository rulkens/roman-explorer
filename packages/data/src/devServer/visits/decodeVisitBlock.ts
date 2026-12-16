import type { VisitArray } from '../../@types/asdf/VisitArray';
import type { VisitBlocks } from '../../@types/stack/VisitBlocks';
import { decodeLz4Chunks } from '../../utils/asdf/decodeLz4Chunks';
import { blockUsed } from './blockUsed';

/** lz4-decodes the block into little-endian raw bytes; `verifyVisitBlock` checks it first, once. */
export function decodeVisitBlock(visit: VisitBlocks, array: VisitArray): Uint8Array {
    const [rows, cols] = visit.tree.shape;
    const planes = array === 'context' ? visit.tree.contextPlanes : 1;
    // f32 data and weight, u32 context: four bytes a value either way.
    return decodeLz4Chunks(
        blockUsed(visit, array).used,
        planes * rows * cols * Float32Array.BYTES_PER_ELEMENT,
    );
}
