import { useCallback } from 'react';
import type { ReactNode } from 'react';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import { skyReady } from '../../store/sky/actions';
import { useAppDispatch } from '../../store/hooks';
import { sagaMiddleware } from '../../store/store';
import SkyView from '../SkyView/SkyView';

function SkyViewContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const onReady = useCallback(
        (adapter: SkyAdapter) => {
            sagaMiddleware.setContext({ skyAdapter: adapter });
            dispatch(skyReady());
        },
        [dispatch],
    );
    return <SkyView onReady={onReady} />;
}

export default SkyViewContainer;
