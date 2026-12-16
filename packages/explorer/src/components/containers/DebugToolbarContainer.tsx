import { useCallback, useEffect } from 'react';
import type { ReactNode } from 'react';
import { debugToggled, snapshotRequested } from '../../store/debug/actions';
import { SNAPSHOT_SUPPORTED } from '../../store/debug/debug.constants';
import { useAppDispatch, useAppSelector } from '../../store/@global/hooks';
import { layerToggled, mosaicOpacityChanged } from '../../store/layers/actions';
import { LAYERS } from '../../store/layers/layers.constants';
import { isTyping } from '../../utils/dom/isTyping';
import DebugToolbar from '../viewTools/DebugToolbar/DebugToolbar';
import { DEBUG_KEYS } from '../viewTools/DebugToolbar/DebugToolbar.constants';
import { selectDebugOpen, selectSnapshotStatus } from '../../store/debug/selectors';
import { selectLayersVisible, selectMosaicOpacity } from '../../store/layers/selectors';

function DebugToolbarContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const open = useAppSelector(selectDebugOpen);
    const layers = useAppSelector(selectLayersVisible);
    const mosaicOpacity = useAppSelector(selectMosaicOpacity);
    const snapshot = useAppSelector(selectSnapshotStatus);
    const onMosaicOpacity = useCallback(
        (opacity: number) => dispatch(mosaicOpacityChanged(opacity)),
        [dispatch],
    );
    const onSnapshot = useCallback(() => dispatch(snapshotRequested()), [dispatch]);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (
                DEBUG_KEYS.includes(event.key.toLowerCase()) &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.altKey &&
                !event.repeat &&
                !isTyping(event.target)
            ) {
                dispatch(debugToggled());
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [dispatch]);

    if (!open) return null;
    return (
        <DebugToolbar
            layers={LAYERS.map(({ id, label }) => ({ id, label, visible: layers[id] }))}
            onToggleLayer={(id) => dispatch(layerToggled(id))}
            mosaicOpacity={mosaicOpacity}
            onMosaicOpacity={onMosaicOpacity}
            snapshot={SNAPSHOT_SUPPORTED ? snapshot : null}
            onSnapshot={onSnapshot}
        />
    );
}

export default DebugToolbarContainer;
