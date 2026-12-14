import type { RootState } from '../../../@types/store/RootState';

/** A mosaic is loading or drawn for the selection: none while idle (an empty mix) or capped. */
export function selectMosaicDrawing({ mosaic }: RootState): boolean {
    return mosaic.status === 'loading' || mosaic.status === 'ready';
}
