import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import { describe, expect, it } from 'vitest';
import { PRESETS } from '../../src/store/processingRecipe/processingRecipe.constants';
import { defaultStep } from '../../src/utils/processingRecipe/steps/defaultStep';
import { stepChanged } from '../../src/utils/processingRecipe/steps/stepChanged';

const carina = PRESETS['nasa-carina'];
const toneOf = (steps: Step[]) => steps.find((s) => s.kind === 'tone')!;

describe('stepChanged', () => {
    it("is false at the source's values, whether the step is on or off", () => {
        const tone = toneOf(carina.steps);
        expect(stepChanged(tone, carina)).toBe(false);
        expect(stepChanged({ ...tone, enabled: false }, carina)).toBe(false);
    });

    it("is true once a value leaves the source's, on or off", () => {
        const edited = { ...toneOf(carina.steps), contrast: 1.8 };
        expect(stepChanged(edited, carina)).toBe(true);
        expect(stepChanged({ ...edited, enabled: false }, carina)).toBe(true);
    });

    it('compares with the registry default when the source is gone', () => {
        expect(stepChanged(defaultStep('tone'), undefined)).toBe(false);
        expect(stepChanged(toneOf(carina.steps), undefined)).toBe(true);
    });
});
