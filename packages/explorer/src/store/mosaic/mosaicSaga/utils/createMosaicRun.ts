import type { MosaicRun } from '../../../../@types/mosaic/MosaicRun';
import type { PlannedTile } from '../../../../@types/mosaic/PlannedTile';

export function createMosaicRun(tiles: PlannedTile[]): MosaicRun {
    return {
        queue: [...tiles],
        pending: [],
        total: tiles.length,
        done: 0,
        failed: 0,
        replaced: false,
        abort: new AbortController(),
    };
}
