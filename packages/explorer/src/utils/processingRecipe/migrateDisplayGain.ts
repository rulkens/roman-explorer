import { MAX_EXPOSURE_STOPS } from '../../processingRecipes/steps/input/stretchStep.constants';
import { isRecord } from '../fields/isRecord';

/**
 * A file's retired display step folded into its stretch: gain g becomes exposure log2 g in tenths of a stop, within
 * the slider's reach; an exposure the stretch already holds wins. The gain scaled the colour after the curve and
 * exposure scales the signal before it, so the look moves a little. A gain that is not a positive number goes with
 * the step. Shapes it cannot read pass through for `parseProcessingRecipe` to report.
 */
export function migrateDisplayGain(json: Record<string, unknown>): Record<string, unknown> {
    const steps = Array.isArray(json.steps) ? json.steps : [];
    const display = steps.find((s) => isRecord(s) && s.kind === 'display');
    if (!isRecord(display)) return json;
    const kept = steps.filter((s) => s !== display);
    const { gain } = display;
    if (typeof gain !== 'number' || !Number.isFinite(gain) || gain <= 0)
        return { ...json, steps: kept };
    const stops = Math.round(Math.log2(gain) * 10) / 10;
    const exposure = Math.min(MAX_EXPOSURE_STOPS, Math.max(-MAX_EXPOSURE_STOPS, stops));
    const stretch = kept.find((s) => isRecord(s) && s.kind === 'stretch');
    if (!isRecord(stretch)) return { ...json, steps: [...kept, { kind: 'stretch', exposure }] };
    return {
        ...json,
        steps: kept.map((s) =>
            s === stretch && !('exposure' in stretch) ? { ...stretch, exposure } : s,
        ),
    };
}
