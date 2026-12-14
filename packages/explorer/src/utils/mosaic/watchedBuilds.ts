import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { KnownManifests } from '../../@types/levels/KnownManifests';
import type { OkMosaicPlan } from '../../@types/mosaic/OkMosaicPlan';
import { nearestFirst } from './nearestFirst';

/**
 * The builds a scene follows on the progress stream: all of `plan.toBuild` when it fits `cap`, so the set never
 * changes and the rows count up; else the `cap` nearest `centre` whose manifest `known` lacks. Sorted by name, so
 * an unchanged pick compares equal however the view turned.
 */
export function watchedBuilds(
    plan: OkMosaicPlan,
    centre: Vec2,
    known: KnownManifests['byFileSet'],
    cap: number,
): string[] {
    const toBuild = new Set(plan.toBuild);
    const fits = toBuild.size <= cap;
    const names = nearestFirst(plan.tiles, centre)
        .flatMap(({ layers }) => layers.map(({ coadd }) => coadd.fileSetName))
        .filter((name) => toBuild.has(name) && (fits || !known[name]));
    return [...new Set(names)].slice(0, cap).sort();
}
