import type { OverlayView } from '../../../../../packages/explorer/src/@types/overlay/OverlayView';
import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import { CHECK_DISPLAY } from '../../../gpuCheck.constants';

/** The spec's frame: 1728 × 1000 CSS px at dpr 2 is 3456 × 2000 device px, at about 0.5″ per device px (fov 0.5°),
 * so the default 1.5″ colour noise is σ_s ≈ 2.9 px, the chroma passes' factor 2. */
export const FRAME_COST_VIEW: OverlayView = {
    centre: [0, 0],
    fovDeg: 0.5,
    rotationDeg: 0,
    size: [1728, 1000],
    dpr: 2,
};
/** Zoomed in, where the factors are largest (colour noise f 15, the fill f 192): the box passes' loops grow with f. */
export const FRAME_COST_ZOOMED_VIEW: OverlayView = { ...FRAME_COST_VIEW, fovDeg: 0.05 };
export const FRAME_COST_FRAMES = 60;
/** Frames run before the timed ones, so pipelines and the first allocations are out of the numbers. */
export const FRAME_COST_WARMUP = 5;
/** Two timestamps per render pass; a frame records about 12. */
export const TIMESTAMP_SLOTS = 64;
/** One 512² chunk per colour group, each stretched over the screen: the accumulate loads (9 values and 9 mask taps
 * per fragment) are the cost under test, not the chunk. */
export const FRAME_COST_CHUNK_PX = 512;
/** The default look's colour noise and fade (the NASA presets'). */
export const FRAME_COST_CHROMA = { radius: 1.5, fade: 3 };
/** Three primary groups, one filter each, Lupton as the presets draw it. */
export const FRAME_COST_DISPLAY: MosaicDisplay = {
    ...CHECK_DISPLAY,
    layers: ['F213', 'F158', 'F062'].map((filter, group) => ({
        ...CHECK_DISPLAY.layers[0],
        filter,
        group,
        sigmas: [0.05, 0.05],
    })),
    groupWeights: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
    ],
    combine: 'lupton',
    chroma: FRAME_COST_CHROMA,
};
