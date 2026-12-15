import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { OkMosaicPlan } from '../../@types/mosaic/OkMosaicPlan';
import { nearestFirst } from './nearestFirst';

/**
 * The builds a scene follows on the progress stream: every coadd the plan draws, previewed, built or cold, so a
 * build the view starts shows like any other; past `cap`, the `cap` nearest `centre`. Sorted by name, so an
 * unchanged pick compares equal however the view turned.
 */
export function watchedBuilds(plan: OkMosaicPlan, centre: Vec2, cap: number): string[] {
    const names = nearestFirst(plan.tiles, centre).flatMap(({ layers }) =>
        layers.map(({ coadd }) => coadd.fileSetName),
    );
    return [...new Set(names)].slice(0, cap).sort();
}
