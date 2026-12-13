import type { SceneCell } from './SceneCell';

/**
 * What the WebGPU overlay draws: the selected area's skycells.
 * Each cell carries the coadds drawn inside it.
 */
export type OverlayScene = { cells: SceneCell[] };
