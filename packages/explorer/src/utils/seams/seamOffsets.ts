import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { PairOffset } from '../../@types/levels/PairOffset';
import { neighbourPairs } from './neighbourPairs';
import { pairOffset } from './pairOffset';
import { solveOffsets } from './solveOffsets';

/** Each coadd's background offset (MJy/sr) from the strips its neighbours share; a pair with no common finite strip adds nothing. */
export function seamOffsets(
    manifests: LevelManifest[],
    edges: Record<string, LevelImage>,
): Record<string, number> {
    const measured = manifests.filter((m) => m.coadd.fileSetName in edges);
    const offsets = neighbourPairs(measured).flatMap(({ a, b, side }): PairOffset[] => {
        const offset = pairOffset(edges[a], edges[b], side);
        return offset === null ? [] : [{ a, b, offset }];
    });
    return solveOffsets(offsets);
}
