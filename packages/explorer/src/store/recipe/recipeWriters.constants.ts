import {
    libraryLoaded,
    mixChanged,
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
    mixChanged.type,
    stepPatched.type,
    stepEnabled.type,
    stepReset.type,
    recipeStored.type,
    libraryLoaded.type,
];

/** The actions that change `current.mix`: the mosaic re-plans on them, not on a step edit. */
export const MIX_WRITERS: string[] = [mixChanged.type, recipeChosen.type, libraryLoaded.type];
