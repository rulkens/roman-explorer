import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import { PREVIEW_FINEST_LEVEL } from '@roman-explorer/data/utils/levels/levels.constants';
import type { MosaicLayer } from '../../@types/mosaic/MosaicLayer';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { MAX_FULL_RES_TILES, MAX_MOSAIC_SKYCELLS } from './mosaic.constants';

/**
 * Which coadds to draw for these skycells, one per mixed filter, and from which level; over MAX_MOSAIC_SKYCELLS
 * there is no mosaic. A skycell with none of the filters gets no tile, and only tiles count toward the cold build.
 * Above MAX_FULL_RES_TILES a preview stands in for a build: only unpreviewed pairs are to build, and a skycell
 * with no previewed pair is striped until one lands.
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
    const toBuild = candidates.flatMap(({ pairs }) =>
        pairs
            .filter(({ entry }) => !preview || !entry.hasPreview)
            .map(({ entry }) => entry.fileSetName),
    );
    return {
        status: 'ok',
        coldBuildLevel: preview ? PREVIEW_FINEST_LEVEL : 0,
        tiles: candidates.map(({ cell, pairs }) => ({
            name: cell.name,
            corners: cell.corners,
            layers: pairs.map(({ filter, entry: { program, fileSetName } }): MosaicLayer => ({
                filter,
                coadd: { program, fileSetName },
            })),
        })),
        striped: preview
            ? candidates
                  .filter(({ pairs }) => pairs.every(({ entry }) => !entry.hasPreview))
                  .map(({ cell }) => cell)
            : [],
        toBuild: [...new Set(toBuild)],
    };
}
