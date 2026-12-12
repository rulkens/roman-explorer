import type { MosaicProgress } from '../../../../@types/mosaic/MosaicProgress';
import type { MosaicRun } from '../../../../@types/mosaic/MosaicRun';

export function progressOf({ done, total, failed }: MosaicRun): MosaicProgress {
    return { done, total, failed };
}
