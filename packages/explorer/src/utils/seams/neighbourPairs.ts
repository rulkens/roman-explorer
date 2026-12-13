import type { EdgeSide } from '@roman-explorer/data/@types/levels/EdgeSide';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { NeighbourPair } from '../../@types/levels/NeighbourPair';
import { sameNumbers } from './sameNumbers';
import { SKYCELL_STEP_PX } from './seams.constants';

/** B's crpix is smaller by one step on the axis where B follows A (pc = diag(-1, 1), measured on real coadds). */
function sideOf(dx: number, dy: number): EdgeSide | null {
    if (dy === 0 && dx === -SKYCELL_STEP_PX) return 'xHigh';
    if (dy === 0 && dx === SKYCELL_STEP_PX) return 'xLow';
    if (dx === 0 && dy === -SKYCELL_STEP_PX) return 'yHigh';
    if (dx === 0 && dy === SKYCELL_STEP_PX) return 'yLow';
    return null;
}

/** Same-filter skycells on one projection (equal crval and cd) exactly one step apart; each pair once, in input order. */
export function neighbourPairs(manifests: LevelManifest[]): NeighbourPair[] {
    const pairs: NeighbourPair[] = [];
    manifests.forEach((a, i) => {
        for (const b of manifests.slice(i + 1)) {
            if (
                a.filter !== b.filter ||
                !sameNumbers(a.wcs.crval, b.wcs.crval) ||
                !sameNumbers(a.wcs.cd, b.wcs.cd)
            )
                continue;
            const side = sideOf(b.wcs.crpix[0] - a.wcs.crpix[0], b.wcs.crpix[1] - a.wcs.crpix[1]);
            if (side) pairs.push({ a: a.coadd.fileSetName, b: b.coadd.fileSetName, side });
        }
    });
    return pairs;
}
