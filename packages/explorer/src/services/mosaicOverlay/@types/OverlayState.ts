import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';

/** Shared by the overlay's API and its frame loop: `dirty` asks for a redraw even when the view has not moved. */
export type OverlayState = { scene: OverlayScene; display: MosaicDisplay | null; dirty: boolean };
