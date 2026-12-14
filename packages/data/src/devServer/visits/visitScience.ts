import type { VisitBlocks } from '../../@types/stack/VisitBlocks';
import type { VisitScience } from '../../@types/stack/VisitScience';
import { decodeVisitBlock } from './decodeVisitBlock';

const f32 = (raw: Uint8Array) =>
    new Float32Array(raw.buffer, raw.byteOffset, raw.length / Float32Array.BYTES_PER_ELEMENT);
const u32 = (raw: Uint8Array) =>
    new Uint32Array(raw.buffer, raw.byteOffset, raw.length / Uint32Array.BYTES_PER_ELEMENT);

/** Decodes the visit's science image and context once, for every reader of them. */
export function visitScience(visit: VisitBlocks): VisitScience {
    return {
        data: f32(decodeVisitBlock(visit, 'data')),
        context: u32(decodeVisitBlock(visit, 'context')),
        planes: visit.tree.contextPlanes,
    };
}
