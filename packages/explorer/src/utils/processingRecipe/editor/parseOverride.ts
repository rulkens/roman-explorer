/**
 * What a per-filter box's text means: a blank box clears the override (undefined), a finite number
 * above `above` sets it, anything else (a "0" on the way to "0.5" for a spread) is no value yet (null).
 */
export function parseOverride(text: string, above: number): number | undefined | null {
    if (text.trim() === '') return undefined;
    const value = Number(text);
    return Number.isFinite(value) && value > above ? value : null;
}
