import type { Snapshot } from '../../../../@types/store/snapshot/Snapshot';
import type { SnapshotSources } from '../../../../@types/store/snapshot/SnapshotSources';
import { planMosaic } from '../../../../utils/mosaic/planMosaic';

/** The snapshot of `sources`: each part as the store and services hold it, plus what the selection resolves to. */
export function buildSnapshot(sources: SnapshotSources): Snapshot {
    const { when, view, selection, skycells, recipe, source, saved, modified, mix } = sources;
    const { display, layers, request, estimate, delivery, mosaic } = sources;
    const coadds: Record<string, string[]> = {};
    for (const { filter, fileSetName } of skycells.flatMap((skycell) => skycell.filters)) {
        (coadds[filter] ??= []).push(fileSetName);
    }
    const mixFilters = mix.map(({ filter }) => filter);
    const plan = planMosaic(skycells, mixFilters);
    const { status, done, total, failed } = mosaic;
    return {
        when,
        // The overlay's centre and size may be typed arrays, which JSON writes as objects.
        camera: {
            ...view,
            centre: [view.centre[0], view.centre[1]],
            size: [view.size[0], view.size[1]],
        },
        selection: { stored: selection, skycells: skycells.map(({ name }) => name), coadds },
        recipe: {
            current: recipe,
            source: {
                id: recipe.id,
                kind: !source ? 'deleted' : recipe.id in saved ? 'saved' : 'preset',
            },
            modified,
        },
        view: { mix, mosaicOpacity: layers.mosaicOpacity, layers: layers.visible, display },
        export: {
            ...request,
            filters: mixFilters.filter((filter) => !request.skipped.includes(filter)),
            delivery,
            estimate: estimate && {
                baseName: estimate.plan.baseName,
                files: estimate.files.map(({ name, size }) => ({ name, size })),
                total: estimate.total,
                problem: estimate.problem,
            },
        },
        mosaic: {
            status,
            done,
            total,
            failed,
            coldBuildLevel: plan.status === 'ok' ? plan.coldBuildLevel : null,
        },
    };
}
