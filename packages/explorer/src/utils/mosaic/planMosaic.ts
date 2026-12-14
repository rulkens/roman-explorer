import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import { PREVIEW_FINEST_LEVEL } from '@roman-explorer/data/utils/levels/levels.constants';
import type { MosaicLayer } from '../../@types/mosaic/MosaicLayer';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { MAX_FULL_RES_TILES, MAX_MOSAIC_SKYCELLS } from './mosaic.constants';

/**
 * Which coadds to draw for these skycells, one per mixed filter, and from which level; over MAX_MOSAIC_SKYCELLS
 * there is no mosaic. A skycell with none of the filters gets no tile, and only tiles count toward the level.
 * Above MAX_FULL_RES_TILES only previewed pairs are drawn: a skycell left with none is striped instead.
 */
export function planMosaic(skycells: Skycell[], filters: FilterId[]): MosaicPlan {
    if (skycells.length > MAX_MOSAIC_SKYCELLS) return { status: 'capped', count: skycells.length };
    const candidates = skycells
        .map((cell) => ({
            cell,
            pairs: filters.flatMap((filter) => {
                const entry = cell.filters.find((f) => f.filter === filter);
                return entry ? [{ filter, entry }] : [];
            }),
        }))
        .filter(({ pairs }) => pairs.length > 0);
    const preview = candidates.length > MAX_FULL_RES_TILES;
    const all = candidates.map(({ cell, pairs }) => ({
        cell,
        layers: pairs
            .filter(({ entry }) => !preview || entry.hasPreview)
            .map(({ filter, entry: { program, fileSetName } }): MosaicLayer => ({
                filter,
                coadd: { program, fileSetName },
            })),
    }));
    return {
        status: 'ok',
        finestLevel: preview ? PREVIEW_FINEST_LEVEL : 0,
        tiles: all
            .filter(({ layers }) => layers.length > 0)
            .map(({ cell, layers }) => ({ name: cell.name, corners: cell.corners, layers })),
        striped: all.filter(({ layers }) => layers.length === 0).map(({ cell }) => cell),
    };
}
