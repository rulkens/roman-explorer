import type { StepDef } from '../../@types/recipe/editor/StepDef';

/** The tone curve's knots, at fixed inputs L = k / (CURVE_KNOTS − 1); the display row holds exactly five. */
export const CURVE_KNOTS = 5;
export const IDENTITY_CURVE = Array.from({ length: CURVE_KNOTS }, (_, k) => k / (CURVE_KNOTS - 1));

/** A handle's value is kept to this many decimals, so ±0.01 steps do not pick up float noise. */
export const CURVE_KNOT_DECIMALS = 3;

export const TONE_STEP: StepDef<'tone'> = {
    kind: 'tone',
    order: 10,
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
