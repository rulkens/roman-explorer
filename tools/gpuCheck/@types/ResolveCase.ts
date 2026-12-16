import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';

/**
 * One resolveCheck case: the real resolve over one texel of the composite pair (`resolveOnce`).
 * `summed` is the rgba16float texel.
 * `softness` is the r16float weighted softness, Σ softness · weight.
 * `bytes` is the rgba8unorm output expected under `display`.
 */
export type ResolveCase = {
    name: string;
    summed: GPUColorDict;
    softness: number;
    display: MosaicDisplay;
    bytes: number[];
};
