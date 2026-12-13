import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { LevelChunk } from '@roman-explorer/data/@types/levels/LevelChunk';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MosaicDisplay } from '../mosaic/MosaicDisplay';
import type { GreyImage } from './GreyImage';
import type { OverlayScene } from './OverlayScene';

/**
 * The WebGPU mosaic over the sky: the selected area's float chunks and previews.
 * `setScene` drops every texture outside the new scene.
 * `setDisplay` writes uniforms only, never an upload.
 * `lost` resolves when the device is lost, not when `destroy` ends it.
 */
export type MosaicOverlay = {
    setScene(scene: OverlayScene): void;
    uploadLevel(chunk: LevelChunk): void;
    uploadPreview(cell: string, filter: FilterId, grey: GreyImage): void;
    evict(keys: ChunkKey[]): void;
    setDisplay(display: MosaicDisplay): void;
    clear(): void;
    destroy(): void;
    readonly lost: Promise<void>;
};
