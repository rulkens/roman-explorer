import type { StepDef } from '../../@types/recipe/StepDef';

/** Its defaults are the identity, which is what an absent saturation step draws (mosaicDisplay). */
export const SATURATION_STEP: StepDef<'saturation'> = {
    kind: 'saturation',
    order: 9,
    required: false,
    label: 'Saturation',
    defaults: { kind: 'saturation', saturation: 1, vibrance: 0 },
    fields: [
        {
            type: 'number',
            key: 'saturation',
            label: 'Saturation',
            min: 0,
            max: 2,
            step: 0.01,
            scale: 'linear',
        },
        {
            type: 'number',
            key: 'vibrance',
            label: 'Vibrance',
            min: 0,
            max: 1,
            step: 0.01,
            scale: 'linear',
        },
    ],
    summary: (s) => `saturation ${s.saturation} · vibrance ${s.vibrance}`,
};
