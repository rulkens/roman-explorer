import { DEG } from '@roman-explorer/data/skycells.constants';
import type { OverlayView } from '../../../../../packages/explorer/src/@types/overlay/OverlayView';
import type { GpuMesh } from '../../../../../packages/explorer/src/services/mosaicOverlay/@types/GpuMesh';
import { CHECK_VIEW } from '../../../gpuCheck.constants';
import { cornerOffsets } from './cornerOffsets';
import { gpuBuffer } from '../gpuBuffer';

/** Runs in the page: one quad whose corners land on `view`'s clip corners (square, aspect 1: a wider view is covered,
 * a taller one is not), uv 0 to 1 over a member's texture. */
export function checkQuad(
    device: GPUDevice,
    view: OverlayView = CHECK_VIEW,
): Pick<GpuMesh, 'offsets' | 'uv' | 'indices' | 'indexCount'> {
    return {
        offsets: gpuBuffer(
            device,
            cornerOffsets(view.fovDeg * DEG),
            GPUBufferUsage.VERTEX,
            'gpucheck-quad-offsets',
        ),
        uv: gpuBuffer(
            device,
            new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
            GPUBufferUsage.VERTEX,
            'gpucheck-quad-uv',
        ),
        indices: gpuBuffer(
            device,
            new Uint32Array([0, 1, 2, 1, 3, 2]),
            GPUBufferUsage.INDEX,
            'gpucheck-quad-indices',
        ),
        indexCount: 6,
    };
}
