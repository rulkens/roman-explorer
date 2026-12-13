/**
 * Why a PUT body is not storable under `id`, or null when it is. Only the file's identity is
 * checked; the client's `parseProcessingRecipe` validates the rest when the library loads.
 */
export function checkProcessingRecipeBody(id: string, text: string): string | null {
    let body: unknown;
    try {
        body = JSON.parse(text);
    } catch {
        return 'body is not JSON';
    }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return 'body is not a JSON object';
    }
    const { id: bodyId, version } = body as Record<string, unknown>;
    if (bodyId !== id) return 'body id differs from the path id';
    if (typeof version !== 'number') return 'version is not a number';
    return null;
}
