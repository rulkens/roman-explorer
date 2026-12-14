import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import type { MosaicDisplay } from '../mosaic/display/MosaicDisplay';
import type { ClipInspect } from './histogram/ClipInspect';
import type { OutputHistogram } from './histogram/OutputHistogram';
import type { OverlayScene } from './OverlayScene';

/**
 * The WebGPU mosaic over the sky: the selected area's float chunks.
 * `setScene` drops every texture outside the new scene.
 * `setDisplay` and `setOpacity` write uniforms only, never an upload.
 * `lost` resolves when the device is lost.
 */
export type MosaicOverlay = {
    setScene(scene: OverlayScene): void;
    uploadLevel(chunk: F16Chunk): void;
    evict(keys: ChunkKey[]): void;
    setDisplay(display: MosaicDisplay): void;
    setOpacity(opacity: number): void;
    /** Draws the clip overlay for the shown sides: a redraw, never an upload. */
    setInspect(inspect: ClipInspect): void;
    /** The output histogram, at most every READBACK_INTERVAL_MS, when it changed and once to each new listener;
     *  returns the unsubscribe. */
    subscribe(listener: (histogram: OutputHistogram) => void): () => void;
    clear(): void;
    readonly lost: Promise<void>;
};
