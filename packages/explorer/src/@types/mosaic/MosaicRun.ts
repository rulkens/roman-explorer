import type { MosaicTile } from './MosaicTile';
import type { PlannedTile } from './PlannedTile';

/**
 * One build of a plan, shared by its tile workers: `queue` is what no worker has taken yet,
 * `pending` what is built but not yet on the sky; `replaced` once the first batch cleared the old mosaic.
 */
export type MosaicRun = {
    queue: PlannedTile[];
    pending: MosaicTile[];
    total: number;
    done: number;
    failed: number;
    replaced: boolean;
    abort: AbortController;
};
