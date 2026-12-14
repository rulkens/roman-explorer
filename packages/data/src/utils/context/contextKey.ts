/**
 * The input combination that made pixel `p`, as a key: its `planes` context words joined by commas ("5" is
 * inputs 0 and 2 of a one-plane context). `context` holds the planes of an `n`-pixel image one after another.
 */
export function contextKey(context: Uint32Array, planes: number, n: number, p: number): string {
    let key = String(context[p]);
    for (let plane = 1; plane < planes; plane++) key += `,${context[plane * n + p]}`;
    return key;
}
