import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';

/**
 * Equal signatures mean the same mosaic. The cache merges on every pan, so the saga
 * restarts only when this changes, not on every merge. An empty plan is `''`.
 */
export function mosaicSignature(plan: MosaicPlan): string {
    if (plan.status === 'capped') return `capped:${plan.count}`;
    return plan.tiles.map((t) => `${t.name}|${t.urls.join('|')}`).join(';');
}
