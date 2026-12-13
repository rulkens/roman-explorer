import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { ProcessingRecipeIssue } from '../../@types/processingRecipe/ProcessingRecipeIssue';
import type { ProcessingRecipeLibrary } from '../../@types/processingRecipe/ProcessingRecipeLibrary';
import { parseProcessingRecipe } from './parseProcessingRecipe';

const isProcessingRecipe = (
    parsed: ProcessingRecipe | ProcessingRecipeIssue[] | null,
): parsed is ProcessingRecipe => !!parsed && !Array.isArray(parsed);

// Where an id is in both stores, the later `updatedAt` wins (ISO strings sort as time).
function newestById(processingRecipes: ProcessingRecipe[]): Record<string, ProcessingRecipe> {
    const merged: Record<string, ProcessingRecipe> = {};
    for (const processingRecipe of processingRecipes) {
        const held = merged[processingRecipe.id];
        if (!held || processingRecipe.updatedAt > held.updatedAt)
            merged[processingRecipe.id] = processingRecipe;
    }
    return merged;
}

/**
 * The library from what the two stores hold, as read: `browser` is the localStorage map by id,
 * `disk` the dev server's list, `current` the persisted current processing recipe (null when none). A bad
 * entry is skipped and reported: a browser value that is no map is one, a disk answer that is
 * no list holds nothing.
 */
export function loadedLibrary(
    browser: unknown,
    disk: unknown,
    current: unknown,
): ProcessingRecipeLibrary {
    const browserEntries =
        browser === null
            ? []
            : typeof browser === 'object' && !Array.isArray(browser)
              ? Object.values(browser)
              : [browser];
    const parsed = [...browserEntries, ...(Array.isArray(disk) ? disk : [])].map(
        parseProcessingRecipe,
    );
    const parsedCurrent = current === null ? null : parseProcessingRecipe(current);
    return {
        saved: newestById(parsed.filter(isProcessingRecipe)),
        current: isProcessingRecipe(parsedCurrent) ? parsedCurrent : null,
        issues: [...parsed, parsedCurrent].filter(Array.isArray).flat(),
    };
}
