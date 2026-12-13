import { memo, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
    recipeChosen,
    recipeDeleted,
    recipeRestored,
    recipeSaved,
    recipeSavedAs,
} from '../../store/recipe/actions';
import { PRESETS } from '../../store/recipe/recipe.constants';
import { selectIsModified } from '../../store/recipe/selectors/selectIsModified';
import { selectRecipeState } from '../../store/recipe/selectors/selectRecipeState';
import RecipeRow from '../AreaPanel/RecipeRow/RecipeRow';

function RecipeRowContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const { current, saved, disk, diskReason, issues } = useAppSelector(selectRecipeState);
    const modified = useAppSelector(selectIsModified);
    // Held here, not in the store: Undo is the one place a deleted recipe is wanted back.
    const [deleted, setDeleted] = useState<Recipe | null>(null);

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
        dispatch(recipeChosen(id));
    }
    function onDelete() {
        setDeleted(saved[current.id]);
        dispatch(recipeDeleted(current.id));
    }
    function onUndo() {
        if (deleted) dispatch(recipeRestored(deleted));
        setDeleted(null);
    }
    function onSave() {
        setDeleted(null);
        dispatch(recipeSaved());
    }
    function onSaveAs(name: string) {
        setDeleted(null);
        dispatch(recipeSavedAs(name));
    }

    return (
        <RecipeRow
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

export default memo(RecipeRowContainer);
