import { useCallback } from 'react';
import type { ReactNode } from 'react';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import { setSkyAdapter } from '../../resources/skyAdapter/skyAdapterHolder';
import { skyReady } from '../../store/sky/skySlice';
import { useAppDispatch } from '../../store/hooks';
import SkyView from '../SkyView/SkyView';

function SkyViewContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const onReady = useCallback(
        (adapter: SkyAdapter) => {
            setSkyAdapter(adapter);
            dispatch(skyReady());
        },
        [dispatch],
    );
    return <SkyView onReady={onReady} />;
}

export default SkyViewContainer;
