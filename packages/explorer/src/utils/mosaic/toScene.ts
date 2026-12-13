import type { OkMosaicPlan } from '../../@types/mosaic/OkMosaicPlan';
import type { OverlayScene } from '../../@types/overlay/OverlayScene';

/** What the overlay draws for a plan: every tile's coadds, manifests still to come. */
export function toScene(plan: OkMosaicPlan): OverlayScene {
    return {
        cells: plan.tiles.map(({ name, corners, layers }) => ({
            name,
            corners,
            coadds: layers.map(({ filter, coadd }) => ({ filter, ref: coadd, manifest: null })),
        })),
    };
}
