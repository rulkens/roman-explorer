import type { StepDef } from '../../@types/recipe/StepDef';

/** The tone curve's knots, at fixed inputs L = k / (CURVE_KNOTS − 1); the display row holds exactly five. */
export const CURVE_KNOTS = 5;
export const IDENTITY_CURVE = Array.from({ length: CURVE_KNOTS }, (_, k) => k / (CURVE_KNOTS - 1));

/** A handle's value is kept to this many decimals, so ±0.01 steps do not pick up float noise. */
export const CURVE_KNOT_DECIMALS = 3;

/** Its defaults are the identity, which is what an absent tone step draws (mosaicDisplay). */
export const TONE_STEP: StepDef<'tone'> = {
    kind: 'tone',
    order: 8,
    required: false,
    label: 'Tone',
    defaults: { kind: 'tone', contrast: 1, curve: IDENTITY_CURVE },
    fields: [
        {
            type: 'number',
            key: 'contrast',
            label: 'Contrast',
            min: 0.5,
            max: 2,
            step: 0.01,
            scale: 'log',
        },
        { type: 'curve', key: 'curve', label: 'Curve' },
    ],
    summary: (s) =>
        `contrast ${s.contrast}` +
        (s.curve.some((y, k) => y !== IDENTITY_CURVE[k]) ? ' · curve' : ''),
};
