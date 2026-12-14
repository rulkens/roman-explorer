import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import { describe, expect, it } from 'vitest';
import { STEP_REGISTRY } from '../../src/processingRecipes/processingRecipes.constants';
import { drawnStep } from '../../src/utils/fields/drawnStep';
import { fieldState } from '../../src/utils/fields/fieldState';

const stretch = STEP_REGISTRY.stretch;
const spec = (key: string) => stretch.fields.find((f) => f.key === key)!;

/** Softness's and Sigmas' states for a stretch in `soften` mode, with or without σ. */
function states(soften: 'fixed' | 'noise', sigmaAvailable: boolean) {
    const step: Step = { ...stretch.defaults, soften, enabled: true };
    const values = step as Record<string, unknown>;
    const drawn = drawnStep(step, sigmaAvailable) as Record<string, unknown>;
    return ['softness', 'noiseSigmas'].map((key) =>
        fieldState(
            spec(key),
            (k) => values[k],
            (k) => drawn[k],
        ),
    );
}

describe('fieldState', () => {
    it('with σ, showWhen alone decides', () => {
        expect(states('noise', true)).toEqual(['hidden', 'shown']);
        expect(states('fixed', true)).toEqual(['shown', 'hidden']);
    });

    it('noise without σ shows the Softness that draws and disables Sigmas', () => {
        expect(states('noise', false)).toEqual(['shown', 'disabled']);
    });

    it('fixed without σ is as with it', () => {
        expect(states('fixed', false)).toEqual(['shown', 'hidden']);
    });
});

describe('fieldState of an idle step', () => {
    it('disables every number field, with or without showWhen', () => {
        const none = () => undefined;
        expect(fieldState(spec('black'), none, none, true)).toBe('disabled');
        expect(fieldState(spec('softness'), none, none, true)).toBe('disabled');
    });

    it('an idle step keeps its choices live', () => {
        const none = () => undefined;
        const [filter, amount] = STEP_REGISTRY.luminance.fields;
        expect(fieldState(filter, none, none, true)).toBe('shown');
        expect(fieldState(amount, none, none, true)).toBe('disabled');
    });
});
