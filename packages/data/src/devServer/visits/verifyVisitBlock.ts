import type { VisitArray } from '../../@types/asdf/VisitArray';
import type { BuildLogger } from '../../@types/devServer/BuildLogger';
import type { VisitBlocks } from '../../@types/stack/VisitBlocks';
import { blockMd5 } from './blockMd5';
import { blockUsed } from './blockUsed';

/** Throws when the block's MD5 differs from its header's; a block without one only logs. */
export function verifyVisitBlock(visit: VisitBlocks, array: VisitArray, logger: BuildLogger): void {
    const { fileSetName } = visit.coadd;
    const index = visit.tree.blocks[array];
    const { header, used } = blockUsed(visit, array);
    if (!header.checksum) {
        logger.warn(`levels: ${fileSetName} block ${index} has no checksum`);
        return;
    }
    const expected = Buffer.from(header.checksum).toString('hex');
    const actual = blockMd5(used);
    if (actual !== expected)
        throw new Error(
            `${fileSetName}: block ${index} MD5 mismatch (header ${expected}, read ${actual}); the download is corrupt`,
        );
}
