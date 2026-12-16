import { memo, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { useAppDispatch, useAppSelector } from '../../../store/@global/hooks';
import {
    processingRecipeChosen,
    processingRecipeDeleted,
    processingRecipeRestored,
    processingRecipeSaved,
    processingRecipeSavedAs,
} from '../../../store/processingRecipe/actions';
import { PRESETS } from '../../../store/processingRecipe/processingRecipe.constants';
import { selectIsModified } from '../../../store/processingRecipe/selectors/selectIsModified';
import { selectProcessingRecipeHeader } from '../../../store/processingRecipe/selectors/selectProcessingRecipeHeader';
import ProcessingRecipeRow from '../../AreaPanel/ProcessingRecipeRow/ProcessingRecipeRow';

function ProcessingRecipeRowContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const { current, saved, disk, diskReason, issues } = useAppSelector(
        selectProcessingRecipeHeader,
    );
    const modified = useAppSelector(selectIsModified);
    // Held here, not in the store: Undo is the one place a deleted processing recipe is wanted back.
    const [deleted, setDeleted] = useState<ProcessingRecipe | null>(null);

    const presets = useMemo(() => Object.values(PRESETS).map(({ id, name }) => ({ id, name })), []);
    const savedOptions = useMemo(
        () => Object.values(saved).map(({ id, name }) => ({ id, name })),
        [saved],
    );
    const sourceIsSaved = current.id in saved;
    // A deleted source leaves `current` with nothing to return to; the select still names it.
    const orphan =
        current.id in PRESETS || sourceIsSaved ? null : { id: current.id, name: current.name };

    function onChoose(id: string) {
        setDeleted(null);
        dispatch(processingRecipeChosen(id));
    }
    function onDelete() {
        setDeleted(saved[current.id]);
        dispatch(processingRecipeDeleted(current.id));
    }
    function onUndo() {
        if (deleted) dispatch(processingRecipeRestored(deleted));
        setDeleted(null);
    }
    function onSave() {
        setDeleted(null);
        dispatch(processingRecipeSaved());
    }
    function onSaveAs(name: string) {
        setDeleted(null);
        dispatch(processingRecipeSavedAs(name));
    }

    return (
        <ProcessingRecipeRow
            presets={presets}
            saved={savedOptions}
            orphan={orphan}
            currentId={current.id}
            modified={modified}
            disk={disk}
            diskReason={diskReason}
            issues={issues}
            sourceIsSaved={sourceIsSaved}
            deleted={deleted !== null}
            onChoose={onChoose}
            onReset={() => onChoose(current.id)}
            onSave={onSave}
            onSaveAs={onSaveAs}
            onDelete={onDelete}
            onUndo={onUndo}
        />
    );
}

export default memo(ProcessingRecipeRowContainer);
