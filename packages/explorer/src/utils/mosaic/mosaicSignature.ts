import type { MosaicLayer } from '../../@types/mosaic/MosaicLayer';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';

/**
 * Equal signatures mean the same mosaic: cells, mixed coadds, coadds to build (which imply the stripes) and
 * cold build level. The saga restarts only when it changes, so a cache merge or a colour pick does not.
 */
export function mosaicSignature(plan: MosaicPlan): string {
    if (plan.status === 'capped') return `capped:${plan.count}`;
    const layer = ({ coadd }: MosaicLayer) => `${coadd.program}/${coadd.fileSetName}`;
    if (plan.tiles.length === 0) return '';
    const tiles = plan.tiles.map((t) => [t.name, ...t.layers.map(layer)].join('|')).join(';');
    return `${plan.coldBuildLevel}:${tiles}:${plan.toBuild.join(';')}`;
}
