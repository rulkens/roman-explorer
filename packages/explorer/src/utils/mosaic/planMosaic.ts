import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { FilterColor } from '../../@types/color/FilterColor';
import type { MosaicLayer } from '../../@types/mosaic/MosaicLayer';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { MAX_MOSAIC_SKYCELLS } from './mosaic.constants';

/**
 * Which coadds to fetch for these skycells, each with its filter's colour; over
 * MAX_MOSAIC_SKYCELLS there is no mosaic. A skycell with none of the filters gets no tile.
 */
export function planMosaic(skycells: Skycell[], colors: FilterColor[]): MosaicPlan {
    if (skycells.length > MAX_MOSAIC_SKYCELLS) return { status: 'capped', count: skycells.length };
    const layers = (cell: Skycell): MosaicLayer[] =>
        colors.flatMap(({ filter, color }) => {
            const entry = cell.filters.find((f) => f.filter === filter);
            return entry
                ? [{ coadd: { program: entry.program, fileSetName: entry.fileSetName }, color }]
                : [];
        });
    return {
        status: 'ok',
        tiles: skycells
            .map((cell) => ({ name: cell.name, corners: cell.corners, layers: layers(cell) }))
            .filter((tile) => tile.layers.length > 0),
    };
}
