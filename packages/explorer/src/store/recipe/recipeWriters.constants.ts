import {
    libraryLoaded,
    recipeChosen,
    recipeStored,
    stepEnabled,
    stepPatched,
    stepReset,
} from './actions';

// Not in recipe.constants.ts: recipeSlice imports that file, and this one imports actions.
/** Every action that changes `current`: the `current` debounce and DISPLAY_WRITERS both read it. */
export const CURRENT_WRITERS: string[] = [
    recipeChosen.type,
    stepPatched.type,
    stepEnabled.type,
    stepReset.type,
    recipeStored.type,
    libraryLoaded.type,
];
