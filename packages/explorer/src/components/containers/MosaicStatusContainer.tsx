import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectAreaSkycellCount } from '../../store/@global/selectors/selectAreaSkycellCount';
import { mosaicRetried } from '../../store/mosaic/actions';
import { selectMosaic } from '../../store/mosaic/selectors';
import MosaicStatus from '../AreaPanel/MosaicStatus/MosaicStatus';

function MosaicStatusContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const mosaic = useAppSelector(selectMosaic);
    const skycellCount = useAppSelector(selectAreaSkycellCount);
    const onRetry = useCallback(() => dispatch(mosaicRetried()), [dispatch]);
    return (
        <MosaicStatus
            mosaic={mosaic}
            skycellCount={skycellCount}
            devServer={import.meta.env.DEV}
            onRetry={onRetry}
            onRestart={() => location.reload()}
        />
    );
}

export default memo(MosaicStatusContainer);
