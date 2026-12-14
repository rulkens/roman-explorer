import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import {
    ORDERED_PARAMS,
    STEP_REGISTRY,
} from '../../../processingRecipes/processingRecipes.constants';

/**
 * `patch` with an ORDERED_PARAMS value that would meet or pass its partner held one field step short
 * of it: parseProcessingRecipe rejects a crossed pair, and a fast drag past the partner must still land.
 */
export function orderedPatch(step: Step, patch: Record<string, unknown>): Record<string, unknown> {
    const next: Record<string, unknown> = { ...step, ...patch };
    const out = { ...patch };
    for (const { kind, low, high } of ORDERED_PARAMS) {
        const [a, b] = [next[low], next[high]];
        if (kind !== step.kind || typeof a !== 'number' || typeof b !== 'number' || a < b) continue;
        const moved = high in patch ? high : low;
        const spec = STEP_REGISTRY[kind].fields.find((field) => field.key === moved);
        const size = spec?.type === 'number' ? spec.step : 0;
        const held = moved === high ? a + size : b - size;
        // toPrecision drops the float noise of the sum (0.5 - 0.01 = 0.49000000000000005).
        out[moved] = Number(held.toPrecision(12));
    }
    return out;
}
