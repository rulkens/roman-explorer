import type { MosaicLayer } from '../../@types/mosaic/MosaicLayer';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';

/**
 * Equal signatures mean the same mosaic: the same cells, mixed coadds, coadds to build and finest
 * level (what is to build implies what is striped). The cache merges on every pan, so the saga restarts only when this changes; colour is not
 * in the plan, so a pick never restarts it. An empty plan is `''`.
 */
export function mosaicSignature(plan: MosaicPlan): string {
    if (plan.status === 'capped') return `capped:${plan.count}`;
    const layer = ({ coadd }: MosaicLayer) => `${coadd.program}/${coadd.fileSetName}`;
    if (plan.tiles.length === 0) return '';
    const tiles = plan.tiles.map((t) => [t.name, ...t.layers.map(layer)].join('|')).join(';');
    return `${plan.finestLevel}:${tiles}:${plan.toBuild.join(';')}`;
}
