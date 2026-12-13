import type { ProcessingRecipeFiles } from '../../@types/processingRecipe/ProcessingRecipeFiles';
import {
    PROCESSING_RECIPE_JSON_HEADERS,
    PROCESSING_RECIPES_URL,
} from './processingRecipeFiles.constants';

// A refusal carries the Response as `cause`, which is how the save saga tells it from an
// unreachable server (fetch's own rejection); the plugin answers refusals in plain text.
async function request(url: string, init?: RequestInit): Promise<Response> {
    const response = await fetch(url, init);
    if (response.ok) return response;
    const reason = (await response.text()) || response.statusText;
    throw new Error(reason, { cause: response });
}

/** The dev server's processing recipe files over `/processing-recipes`. */
export function createProcessingRecipeFiles(): ProcessingRecipeFiles {
    return {
        list: async () => (await request(PROCESSING_RECIPES_URL)).json(),
        put: async (processingRecipe) => {
            const body = JSON.stringify(processingRecipe);
            const init = { method: 'PUT', headers: PROCESSING_RECIPE_JSON_HEADERS, body };
            await request(`${PROCESSING_RECIPES_URL}/${processingRecipe.id}`, init);
        },
        remove: async (id) => {
            await request(`${PROCESSING_RECIPES_URL}/${id}`, { method: 'DELETE' });
        },
    };
}
