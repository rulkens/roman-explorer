const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);
const stepOfKind = (steps: unknown[], kind: string) =>
    steps.find((s): s is Record<string, unknown> => isRecord(s) && s.kind === kind);

/**
 * A version 1 file as version 2: the mix moves into the recipe. A `fixed` step's colours become
 * coloured entries, plus the luminance filter uncoloured (it took no hue); `spread`, a colour map or
 * no colour step leave the mix to the area (null), as version 1 did. `spread` and `fixed` become `hues`.
 * Shapes it cannot read pass through for `parseRecipe` to report.
 */
export function upgradeV1(json: Record<string, unknown>): Record<string, unknown> {
    const steps = Array.isArray(json.steps) ? json.steps : [];
    const colour = stepOfKind(steps, 'colour');
    let mix: Record<string, unknown>[] | null = null;
    if (colour?.mode === 'fixed') {
        const colours = isRecord(colour.colours) ? colour.colours : {};
        const luminance = stepOfKind(steps, 'luminance')?.filter;
        const coloured = Object.entries(colours).map(([filter, color]) => ({ filter, color }));
        const unhued = typeof luminance === 'string' && !(luminance in colours);
        mix = unhued ? [...coloured, { filter: luminance }] : coloured;
    }
    const hues = colour?.mode === 'spread' || colour?.mode === 'fixed';
    return {
        ...json,
        version: 2,
        mix,
        steps: hues
            ? steps.map((s) => (s === colour ? { kind: 'colour', mode: 'hues' } : s))
            : json.steps,
    };
}
