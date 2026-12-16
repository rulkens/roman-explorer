import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { selectionCleared } from '../../store/selection/actions';
import { useAppDispatch } from '../../store/@global/hooks';
import { isTyping } from '../../utils/dom/isTyping';

/** Esc clears the selection. Renders nothing. A drag being drawn swallows its own Esc before this sees it. */
function ClearSelectionKeyContainer(): ReactNode {
    const dispatch = useAppDispatch();

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            // Esc in a text field belongs to the field (it clears a search box).
            if (event.key === 'Escape' && !event.repeat && !isTyping(event.target)) {
                dispatch(selectionCleared());
            }
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [dispatch]);

    return null;
}

export default ClearSelectionKeyContainer;
