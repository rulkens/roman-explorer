import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { Rgb } from '../../@types/color/Rgb';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { MAX_MOSAIC_SKYCELLS } from './mosaic.constants';
import { previewUrl } from './previewUrl';

/** Which previews to fetch for these skycells; over `cap` skycells there is no mosaic. */
export function planMosaic(
    skycells: Skycell[],
    rgb: Rgb,
    cap: number = MAX_MOSAIC_SKYCELLS,
): MosaicPlan {
    if (skycells.length > cap) return { status: 'capped', count: skycells.length };
    const url = (cell: Skycell, filter: string) => {
        const entry = cell.filters.find((f) => f.filter === filter);
        return entry ? previewUrl(entry.program, entry.fileSetName) : null;
    };
    return {
        status: 'ok',
        tiles: skycells.map((cell) => ({
            name: cell.name,
            corners: cell.corners,
            urls: [url(cell, rgb.r), url(cell, rgb.g), url(cell, rgb.b)],
        })),
    };
}
