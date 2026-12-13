/**
 * The JSON body of every non-200 answer from the API Worker.
 * `error` is a short reason: 'not found' (404), 'bad hp' (400) or 'not seeded' (503).
 */
export type ErrorBody = { error: string };
