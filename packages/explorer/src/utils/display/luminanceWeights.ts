import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { LuminanceStep } from '@roman-explorer/shared/@types/processingRecipe/steps/colour/LuminanceStep';
import type { LayerParams } from '../../@types/overlay/LayerParams';

/**
 * Each layer's weight in the luminance target: inverse variance of its normalised value, (σ₀ · gain / spread)⁻²,
 * normalised to mean 1 over the step's set ([filter], or every layer for 'mix'); 1 without σ₀; 0 outside the set
 * or with the step off (undefined). Inverse variance is the least-noise sum, so a noisy filter adds detail, not grain.
 */
export function luminanceWeights(
    step: LuminanceStep | undefined,
    layers: LayerParams[],
): Record<FilterId, number> {
    const inSet = layers.filter(
        ({ filter }) => step !== undefined && (step.filter === 'mix' || step.filter === filter),
    );
    const precision = ({ sigmas, gain, spread }: LayerParams) => {
        const sigmaN = (sigmas[0] * gain) / spread;
        return sigmaN > 0 ? sigmaN ** -2 : null;
    };
    const known = inSet.map(precision).filter((p): p is number => p !== null);
    const mean = known.reduce((s, p) => s + p, 0) / known.length;
    return Object.fromEntries(
        layers.map((layer) => {
            if (!inSet.includes(layer)) return [layer.filter, 0];
            const p = precision(layer);
            return [layer.filter, p === null ? 1 : p / mean];
        }),
    ) as Record<FilterId, number>;
}
