import type { RootState } from '../../../@types/store/RootState';

/** The mosaic has loaded and measured: only then do the pools an export draws from hold the area's pixels. */
export function selectMosaicReady({ mosaic }: RootState): boolean {
    return mosaic.status === 'ready';
}
