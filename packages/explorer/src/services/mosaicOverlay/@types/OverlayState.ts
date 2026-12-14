import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';

/**
 * The overlay's latest scene, display and opacity, shared by its API and its frame loop.
 * `display` is null until the first `setDisplay`; nothing draws before it.
 * `dirty` asks for a redraw even when the view has not moved.
 */
export type OverlayState = {
    scene: OverlayScene;
    display: MosaicDisplay | null;
    opacity: number;
    dirty: boolean;
};
