import { memo, useCallback, useMemo, useState } from 'react';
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
import { selectIsModified, selectRecipeState } from '../../store/recipe/selectors';
import RecipeRow from '../AreaPanel/RecipeRow/RecipeRow';

const toOption = ({ id, name }: Recipe) => ({ id, name });

function RecipeRowContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const { saved, sourceId, disk, diskReason, issues } = useAppSelector(selectRecipeState);
    const modified = useAppSelector(selectIsModified);
    // Held here, not in the store: Undo is the one place a deleted recipe is wanted back.
    const [deleted, setDeleted] = useState<Recipe | null>(null);

    const presets = useMemo(() => Object.values(PRESETS).map(toOption), []);
    const savedOptions = useMemo(() => Object.values(saved).map(toOption), [saved]);
    const sourceIsSaved = sourceId in saved;

    const onChoose = useCallback(
        (id: string) => {
            setDeleted(null);
            dispatch(recipeChosen(id));
        },
        [dispatch],
    );
    const onDelete = useCallback(() => {
        setDeleted(saved[sourceId]);
        dispatch(recipeDeleted(sourceId));
    }, [dispatch, saved, sourceId]);
    const onUndo = useCallback(() => {
        if (deleted) dispatch(recipeRestored(deleted));
        setDeleted(null);
    }, [dispatch, deleted]);
    const onSave = useCallback(() => {
        setDeleted(null);
        dispatch(recipeSaved());
    }, [dispatch]);
    const onSaveAs = useCallback(
        (name: string) => {
            setDeleted(null);
            dispatch(recipeSavedAs(name));
        },
        [dispatch],
    );

    return (
        <RecipeRow
            presets={presets}
            saved={savedOptions}
            sourceId={sourceId}
            modified={modified}
            disk={disk}
            diskReason={diskReason}
            issues={issues}
            sourceIsSaved={sourceIsSaved}
            deleted={deleted !== null}
            onChoose={onChoose}
            onReset={() => onChoose(sourceId)}
            onSave={onSave}
            onSaveAs={onSaveAs}
            onDelete={onDelete}
            onUndo={onUndo}
        />
    );
}

export default memo(RecipeRowContainer);
