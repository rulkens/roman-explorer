import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import { PREVIEW_FINEST_LEVEL } from '@roman-explorer/data/utils/levels/levels.constants';
import type { MosaicLayer } from '../../@types/mosaic/MosaicLayer';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { MAX_FULL_RES_TILES, MAX_MOSAIC_SKYCELLS } from './mosaic.constants';

/**
 * Which coadds to draw for these skycells, one per mixed filter, and from which level; over MAX_MOSAIC_SKYCELLS
 * there is no mosaic. A skycell with none of the filters gets no tile, and only tiles count toward the level.
 */
export function planMosaic(skycells: Skycell[], filters: FilterId[]): MosaicPlan {
    if (skycells.length > MAX_MOSAIC_SKYCELLS) return { status: 'capped', count: skycells.length };
    const layers = (cell: Skycell): MosaicLayer[] =>
        filters.flatMap((filter) => {
            const entry = cell.filters.find((f) => f.filter === filter);
            return entry
                ? [{ filter, coadd: { program: entry.program, fileSetName: entry.fileSetName } }]
                : [];
        });
    const tiles = skycells
        .map((cell) => ({ name: cell.name, corners: cell.corners, layers: layers(cell) }))
        .filter((tile) => tile.layers.length > 0);
    const finestLevel = tiles.length > MAX_FULL_RES_TILES ? PREVIEW_FINEST_LEVEL : 0;
    return { status: 'ok', finestLevel, tiles };
}
