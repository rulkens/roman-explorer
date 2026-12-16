import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/@global/hooks';
import { selectAreaSkycellCount } from '../../../store/@global/selectors/selectAreaSkycellCount';
import { mosaicRetried } from '../../../store/mosaic/actions';
import { selectMosaicStatusLine } from '../../../store/mosaic/selectors/selectMosaicStatusLine';
import MosaicStatus from '../../AreaPanel/MosaicStatus/MosaicStatus';

function MosaicStatusContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const mosaic = useAppSelector(selectMosaicStatusLine);
    const skycellCount = useAppSelector(selectAreaSkycellCount);
    const onRetry = useCallback(() => dispatch(mosaicRetried()), [dispatch]);
    return (
        <MosaicStatus
            mosaic={mosaic}
            skycellCount={skycellCount}
            onRetry={onRetry}
            onRestart={() => location.reload()}
        />
    );
}

export default memo(MosaicStatusContainer);
