import type { PresetNameProblem } from '../../@types/processingRecipe/editor/PresetNameProblem';

/** What stops `name` naming a new preset, or null; `taken` ignores case and edge spaces, as a reader would. */
export function presetNameProblem(
    name: string,
    taken: readonly string[],
): PresetNameProblem | null {
    const wanted = name.trim().toLowerCase();
    if (!wanted) return 'empty';
    return taken.some((each) => each.trim().toLowerCase() === wanted) ? 'taken' : null;
}
