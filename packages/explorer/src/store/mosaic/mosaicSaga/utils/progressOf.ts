import type { MosaicProgress } from '../../../../@types/mosaic/MosaicProgress';

export function progressOf({ done, total, failed }: MosaicProgress): MosaicProgress {
    return { done, total, failed };
}
