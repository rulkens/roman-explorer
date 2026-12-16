import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { DiskStatus } from '../../processingRecipe/DiskStatus';
import type { ProcessingRecipeIssue } from '../../processingRecipe/ProcessingRecipeIssue';

/**
 * The processing recipe slice: the processing recipe being edited, the saved ones, and how the last save went.
 * `current`'s id names the preset or saved processing recipe it started from.
 * `saved` holds the user's processing recipes by id; the presets are not among them.
 * `issues` are the bad entries the library load skipped.
 */
export type ProcessingRecipeState = {
    current: ProcessingRecipe;
    saved: Record<string, ProcessingRecipe>;
    disk: DiskStatus;
    /** The server's answer when `disk` is 'failed'; null otherwise. */
    diskReason: string | null;
    issues: ProcessingRecipeIssue[];
};
