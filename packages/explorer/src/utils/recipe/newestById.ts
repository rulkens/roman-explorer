import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';

/** Both libraries merged; where an id is in both, the later `updatedAt` wins (ISO strings sort as time). */
export function newestById(
    a: Record<string, Recipe>,
    b: Record<string, Recipe>,
): Record<string, Recipe> {
    const merged = { ...a };
    for (const [id, recipe] of Object.entries(b)) {
        if (!merged[id] || recipe.updatedAt > merged[id].updatedAt) merged[id] = recipe;
    }
    return merged;
}
