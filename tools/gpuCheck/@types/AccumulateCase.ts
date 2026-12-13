import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { AccumulateMember } from './AccumulateMember';

/** Accumulate draws summed into one target under `display`, one quad per member. */
export type AccumulateCase = {
    display: MosaicDisplay;
    members: AccumulateMember[];
};
