import { DEG } from '@roman-explorer/data/skycells.constants';
import type { GpuMesh } from '../../../../packages/explorer/src/services/mosaicOverlay/@types/GpuMesh';
import { CHECK_VIEW } from '../../gpuCheck.constants';
import { cornerOffsets } from './cornerOffsets';
import { gpuBuffer } from './gpuBuffer';

/** Runs in the page: one quad whose corners land on CHECK_VIEW's clip corners, uv 0 to 1 over a member's texture. */
export function checkQuad(
    device: GPUDevice,
): Pick<GpuMesh, 'offsets' | 'uv' | 'indices' | 'indexCount'> {
    return {
        offsets: gpuBuffer(device, cornerOffsets(CHECK_VIEW.fovDeg * DEG), GPUBufferUsage.VERTEX),
        uv: gpuBuffer(device, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), GPUBufferUsage.VERTEX),
        indices: gpuBuffer(device, new Uint32Array([0, 1, 2, 1, 3, 2]), GPUBufferUsage.INDEX),
        indexCount: 6,
    };
}
