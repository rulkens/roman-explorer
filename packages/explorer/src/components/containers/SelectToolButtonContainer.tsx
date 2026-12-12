import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { selectionCleared, selectToolToggled } from '../../store/selection/selectionSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { SELECT_KEY } from '../SelectToolButton/SelectToolButton.constants';
import { isTyping } from '../../utils/dom/isTyping';
import SelectToolButton from '../SelectToolButton/SelectToolButton';

function SelectToolButtonContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const armed = useAppSelector((state) => state.selection.armed);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            // Esc in a text field belongs to the field (it clears a search box).
            if (isTyping(event.target)) return;
            // Esc backs out one step: first the armed tool, then the selection.
            if (event.key === 'Escape') dispatch(armed ? selectToolToggled() : selectionCleared());
            else if (
                event.key.toLowerCase() === SELECT_KEY &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.altKey
            ) {
                dispatch(selectToolToggled());
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [dispatch, armed]);

    return <SelectToolButton armed={armed} onToggle={() => dispatch(selectToolToggled())} />;
}

export default SelectToolButtonContainer;
