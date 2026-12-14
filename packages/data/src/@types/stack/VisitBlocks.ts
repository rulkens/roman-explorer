import type { AsdfTree } from '../asdf/AsdfTree';
import type { VisitArray } from '../asdf/VisitArray';
import type { CoaddRef } from '../levels/CoaddRef';

/**
 * One visit as read from MAST: its parsed head and the compressed bytes of each block asked for, by array.
 * The bytes are what `verifyVisitBlock` checks and `decodeVisitBlock` decodes; nothing else reads them.
 */
export type VisitBlocks = {
    coadd: CoaddRef;
    tree: AsdfTree;
    bytes: Partial<Record<VisitArray, Uint8Array>>;
};
