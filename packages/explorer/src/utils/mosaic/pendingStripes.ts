import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { KnownManifests } from '../../@types/levels/KnownManifests';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';

/**
 * The plan's striped skycells still waiting on every pair: one whose tile has a manifest in `known` draws
 * instead. None for a capped plan. A failed pair never lands, so its skycell stays striped.
 */
export function pendingStripes(plan: MosaicPlan, known: KnownManifests['byFileSet']): Skycell[] {
    if (plan.status === 'capped') return [];
    const landed = new Set(
        plan.tiles
            .filter(({ layers }) => layers.some(({ coadd }) => known[coadd.fileSetName]))
            .map(({ name }) => name),
    );
    return plan.striped.filter(({ name }) => !landed.has(name));
}
