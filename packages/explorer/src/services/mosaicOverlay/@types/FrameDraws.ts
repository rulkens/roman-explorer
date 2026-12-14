import type { Mat3 } from '@roman-explorer/shared/@types/math/Mat3';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import type { GpuMesh } from './GpuMesh';
import type { OverlayDraw } from './OverlayDraw';

/**
 * What one frame view draws and how to bind it, so the frame renderer runs one pass list over any source `S`
 * (the scene's chunks in `sceneDraws`, gpu-check's quads in `checkDraws`).
 * `plan` gives the sources by colour group (index = group); `record` one source's layer record inputs, `m` the
 * view basis; `mesh` and `bindGroup` its vertices and its draw group over the layer `records`.
 */
export type FrameDraws<S> = {
    plan(view: OverlayView, display: MosaicDisplay): S[][];
    record(source: S, m: Mat3, display: MosaicDisplay): OverlayDraw;
    mesh(source: S): Pick<GpuMesh, 'offsets' | 'uv' | 'indices' | 'indexCount'>;
    bindGroup(source: S, layout: GPUBindGroupLayout, records: GPUBuffer): GPUBindGroup;
};
