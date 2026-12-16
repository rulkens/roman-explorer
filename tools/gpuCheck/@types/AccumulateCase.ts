import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { AccumulateMember } from './AccumulateMember';

/**
 * One run of the real accumulate shader in gpu-check (`accumulateOnce`).
 * Each member is drawn as one quad under `display`, all summed into one cleared target.
 */
export type AccumulateCase = {
    display: MosaicDisplay;
    members: AccumulateMember[];
};
