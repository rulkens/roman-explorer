import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';
import type { ClipInspect } from '../../../@types/overlay/histogram/ClipInspect';

/**
 * The overlay's latest scene, display, opacity and clip overlay, shared by its API and its frame loop.
 * `display` is null until the first `setDisplay`; nothing draws before it.
 * `dirty` asks for a redraw even when the view has not moved.
 */
export type OverlayState = {
    scene: OverlayScene;
    display: MosaicDisplay | null;
    opacity: number;
    inspect: ClipInspect;
    dirty: boolean;
};
