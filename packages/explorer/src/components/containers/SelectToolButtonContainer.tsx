import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { selectionCleared, selectToolToggled } from '../../store/selection/selectionSlice';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { SELECT_KEY } from '../SelectToolButton/SelectToolButton.constants';
import SelectToolButton from '../SelectToolButton/SelectToolButton';

function isTyping(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
    );
}

function SelectToolButtonContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const armed = useAppSelector((state) => state.selection.armed);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') dispatch(selectionCleared());
            else if (
                event.key.toLowerCase() === SELECT_KEY &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.altKey &&
                !isTyping(event.target)
            ) {
                dispatch(selectToolToggled());
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [dispatch]);

    return <SelectToolButton armed={armed} onToggle={() => dispatch(selectToolToggled())} />;
}

export default SelectToolButtonContainer;
