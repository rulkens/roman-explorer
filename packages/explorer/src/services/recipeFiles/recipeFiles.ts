import type { RecipeFiles } from '../../@types/recipe/RecipeFiles';
import { RECIPE_JSON_HEADERS, RECIPES_URL } from './recipeFiles.constants';

// A refusal carries the Response as `cause`, which is how the save saga tells it from an
// unreachable server (fetch's own rejection); the plugin answers refusals in plain text.
async function request(url: string, init?: RequestInit): Promise<Response> {
    const response = await fetch(url, init);
    if (response.ok) return response;
    const reason = (await response.text()) || response.statusText;
    throw new Error(reason, { cause: response });
}

/** The dev server's recipe files over `/recipes`. */
export function createRecipeFiles(): RecipeFiles {
    return {
        list: async () => (await request(RECIPES_URL)).json(),
        put: async (recipe) => {
            const body = JSON.stringify(recipe);
            const init = { method: 'PUT', headers: RECIPE_JSON_HEADERS, body };
            await request(`${RECIPES_URL}/${recipe.id}`, init);
        },
        remove: async (id) => {
            await request(`${RECIPES_URL}/${id}`, { method: 'DELETE' });
        },
    };
}
