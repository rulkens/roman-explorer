import type { MosaicLayer } from '../../@types/mosaic/MosaicLayer';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';

/**
 * Equal signatures mean the same mosaic. The cache merges on every pan, so the saga
 * restarts only when this changes, not on every merge; a layer's colour is in it, so a
 * colour change restarts it too. An empty plan is `''`.
 */
export function mosaicSignature(plan: MosaicPlan): string {
    if (plan.status === 'capped') return `capped:${plan.count}`;
    const layer = ({ coadd, color }: MosaicLayer) =>
        `${coadd.program}/${coadd.fileSetName}@${color.join(',')}`;
    return plan.tiles.map((t) => [t.name, ...t.layers.map(layer)].join('|')).join(';');
}
