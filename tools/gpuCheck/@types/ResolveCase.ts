import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';

/**
 * One gpuCheck case for the resolve pass: one texel in, the canvas bytes out.
 * `summed` is the rgba16float accumulate texel; `softness` the r16float weighted softness beside it.
 * `bytes` is the rgba8unorm pixel expected under `display`.
 */
export type ResolveCase = {
    name: string;
    summed: GPUColorDict;
    softness: number;
    display: MosaicDisplay;
    bytes: number[];
};
