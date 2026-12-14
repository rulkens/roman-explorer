import {
    libraryLoaded,
    mixChanged,
    processingRecipeChosen,
    processingRecipeStored,
    stepEnabled,
    stepPatched,
    stepReplaced,
    stepReset,
} from './actions';

// Not in processingRecipe.constants.ts: processingRecipeSlice imports that file, and this one imports actions.
/** Every action that changes `current`: the `current` debounce and DISPLAY_WRITERS both read it. */
export const CURRENT_WRITERS: string[] = [
    processingRecipeChosen.type,
    mixChanged.type,
    stepPatched.type,
    stepEnabled.type,
    stepReset.type,
    stepReplaced.type,
    processingRecipeStored.type,
    libraryLoaded.type,
];

/** The actions that change `current.mix`: the mosaic re-plans on them, not on a step edit. */
export const MIX_WRITERS: string[] = [
    mixChanged.type,
    processingRecipeChosen.type,
    libraryLoaded.type,
];
