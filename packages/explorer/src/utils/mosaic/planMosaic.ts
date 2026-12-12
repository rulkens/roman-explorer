import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { Rgb } from '../../@types/color/Rgb';
import type { CoaddRef } from '../../@types/mosaic/CoaddRef';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { MAX_MOSAIC_SKYCELLS } from './mosaic.constants';

/** Which coadds to fetch for these skycells; over MAX_MOSAIC_SKYCELLS there is no mosaic. */
export function planMosaic(skycells: Skycell[], rgb: Rgb): MosaicPlan {
    if (skycells.length > MAX_MOSAIC_SKYCELLS) return { status: 'capped', count: skycells.length };
    const coadd = (cell: Skycell, filter: string): CoaddRef | null => {
        const entry = cell.filters.find((f) => f.filter === filter);
        return entry ? { program: entry.program, fileSetName: entry.fileSetName } : null;
    };
    return {
        status: 'ok',
        tiles: skycells.map((cell) => ({
            name: cell.name,
            corners: cell.corners,
            channels: [coadd(cell, rgb.r), coadd(cell, rgb.g), coadd(cell, rgb.b)],
        })),
    };
}
