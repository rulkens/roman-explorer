import type { EdgeSide } from '@roman-explorer/data/@types/levels/EdgeSide';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import { EDGE_SIDES } from '@roman-explorer/data/utils/levels/levels.constants';
import { MAD_TO_SIGMA } from '@roman-explorer/data/utils/noise/noise.constants';
import { median } from '@roman-explorer/data/utils/noise/median';
import type { PairOffset } from '../../@types/levels/PairOffset';
import { OPPOSITE_SIDE } from './seams.constants';

/**
 * median(A - B) over A's strip on `side` and B's opposite strip, and its error MAD_TO_SIGMA · MAD / √n. Both are
 * cut from a tile's full array, and B's crpix is one core step from A's, so A's strip position i sits on B's
 * opposite strip position i (same i along the strip's depth and the same j along it); no flip. Null when no
 * position is finite in both.
 */
export function pairOffset(
    edgesA: LevelImage,
    edgesB: LevelImage,
    side: EdgeSide,
): Pick<PairOffset, 'offset' | 'sigma'> | null {
    const blockLen = (edgesA.height / EDGE_SIDES.length) * edgesA.width;
    const startA = EDGE_SIDES.indexOf(side) * blockLen;
    const startB = EDGE_SIDES.indexOf(OPPOSITE_SIDE[side]) * blockLen;
    const diffs: number[] = [];
    for (let k = 0; k < blockLen; k++) {
        const d = edgesA.data[startA + k] - edgesB.data[startB + k];
        if (Number.isFinite(d)) diffs.push(d);
    }
    if (diffs.length === 0) return null;
    const offset = median(diffs);
    const mad = median(diffs.map((d) => Math.abs(d - offset)));
    return { offset, sigma: (MAD_TO_SIGMA * mad) / Math.sqrt(diffs.length) };
}
