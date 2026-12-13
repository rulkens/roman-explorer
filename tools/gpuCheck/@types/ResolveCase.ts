import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';

/** One resolve draw: the accumulate targets' texel (`summed` rgba16float, `softness` the r16float weighted
 * softness) under `display`, expected as rgba8unorm `bytes`. */
export type ResolveCase = {
    name: string;
    summed: GPUColorDict;
    softness: number;
    display: MosaicDisplay;
    bytes: number[];
};
