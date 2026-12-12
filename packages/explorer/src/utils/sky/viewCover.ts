import { ang2vec, query_disc_inclusive_nest } from '@hscmap/healpix';
import { HP_ORDER } from '@roman-explorer/data/skycells.constants';
import { MAX_COVER_RANGES, SKYCELL_RADIUS_DEG } from './sky.constants';

const DEG = Math.PI / 180;

/**
 * Order-HP_ORDER healpix ranges covering a disc (degrees), padded by a skycell radius so cells
 * whose centre lies just outside still count. Coarsens the order until the cover fits the API's
 * range limit, so the answer may include cells beyond the disc.
 */
export function viewCover(center: [number, number], radius: number): [number, number][] {
    const v = ang2vec((90 - center[1]) * DEG, center[0] * DEG); // theta = colatitude
    const padded = (radius + SKYCELL_RADIUS_DEG) * DEG;
    for (let k = HP_ORDER; k >= 0; k--) {
        const pixels: number[] = [];
        query_disc_inclusive_nest(2 ** k, v, padded, (p) => pixels.push(p));
        if (pixels.length > MAX_COVER_RANGES && k > 0) continue;
        const span = 4 ** (HP_ORDER - k);
        pixels.sort((a, b) => a - b);
        const ranges: [number, number][] = [];
        for (const p of pixels) {
            const last = ranges[ranges.length - 1];
            if (last && last[1] + 1 === p * span) last[1] = (p + 1) * span - 1;
            else ranges.push([p * span, (p + 1) * span - 1]);
        }
        return ranges;
    }
    return [];
}
