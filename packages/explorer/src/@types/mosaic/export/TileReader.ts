import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import type { PixelWindow } from '../../overlay/frame/PixelWindow';
import type { RenderFrame } from '../../overlay/frame/RenderFrame';
import type { OverlayScene } from '../../overlay/OverlayScene';

/**
 * An offscreen renderer on its own device, used by an export to read tiles back.
 * `read` renders `frame.window` and returns the rgba of `tile`, which lies inside that window.
 * `evict` drops uploaded chunks; `destroy` releases the device.
 */
export type TileReader = {
    uploadLevel(chunk: F16Chunk): void;
    evict(keys: ChunkKey[]): void;
    read(scene: OverlayScene, frame: RenderFrame, tile: PixelWindow): Promise<Float32Array>;
    destroy(): void;
};
