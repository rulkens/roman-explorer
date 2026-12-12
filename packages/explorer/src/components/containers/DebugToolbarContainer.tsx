import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { debugToggled } from '../../store/debug/debugSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { layerToggled } from '../../store/layers/layersSlice';
import { LAYERS } from '../../store/layers/layers.constants';
import { isTyping } from '../../utils/dom/isTyping';
import DebugToolbar from '../DebugToolbar/DebugToolbar';
import { DEBUG_KEYS } from '../DebugToolbar/DebugToolbar.constants';

function DebugToolbarContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const open = useAppSelector((state) => state.debug.open);
    const layers = useAppSelector((state) => state.layers);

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
        />
    );
}

export default DebugToolbarContainer;
