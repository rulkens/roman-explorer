import { query_disc_inclusive_nest } from '@hscmap/healpix';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { MAX_RANGES } from '@roman-explorer/api/api.constants';
import { DEG, HP_ORDER } from '@roman-explorer/data/skycells.constants';
import { SKYCELL_RADIUS_DEG } from './sky.constants';
import { pixelsToRanges } from './pixelsToRanges';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * Order-HP_ORDER healpix ranges covering a disc (degrees), padded by a skycell radius so cells
 * whose centre lies just outside still count. Coarsens the order until the MERGED ranges fit the
 * API's limit (pixels merge when adjacent, so the pixel count overstates the request), so the
 * answer may include cells beyond the disc.
 */
export function viewCover(center: Vec2, radius: number): Vec2[] {
    const v = toUnitVector(...center);
    const padded = (radius + SKYCELL_RADIUS_DEG) * DEG;
    let ranges: Vec2[] = [];
    for (let k = HP_ORDER; k >= 0; k--) {
        const pixels: number[] = [];
        query_disc_inclusive_nest(2 ** k, v, padded, (p) => pixels.push(p));
        ranges = pixelsToRanges(pixels, k, HP_ORDER);
        if (ranges.length <= MAX_RANGES) break;
    }
    return ranges;
}
