import { useCallback } from 'react';
import type { ReactNode } from 'react';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import { createMosaicOverlay } from '../../services/skyOverlay/createMosaicOverlay';
import { gpuStatusChanged } from '../../store/mosaic/actions';
import { skyReady } from '../../store/sky/actions';
import { useAppDispatch } from '../../store/@global/hooks';
import { sagaMiddleware } from '../../store/store';
import SkyView from '../SkyView/SkyView';

function SkyViewContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const onReady = useCallback(
        async (adapter: SkyAdapter) => {
            // After A.aladin(): the overlay's frame loop must run after Aladin's in every frame.
            const mosaicOverlay = await createMosaicOverlay(adapter.overlayHost).catch(
                (reason: unknown) => {
                    // A failed adapter or device request reads as "no WebGPU" in the panel; the reason goes here.
                    console.warn('WebGPU overlay unavailable:', reason);
                    return null;
                },
            );
            sagaMiddleware.setContext({ skyAdapter: adapter, mosaicOverlay });
            dispatch(gpuStatusChanged(mosaicOverlay ? 'ready' : 'unsupported'));
            void mosaicOverlay?.lost.then(() => {
                sagaMiddleware.setContext({ mosaicOverlay: null });
                dispatch(gpuStatusChanged('lost'));
            });
            dispatch(skyReady());
        },
        [dispatch],
    );
    return <SkyView onReady={onReady} />;
}

export default SkyViewContainer;
