import type { StepDef } from '../../@types/processingRecipe/StepDef';

export const BALANCE_STEP: StepDef<'balance'> = {
    required: false,
    label: 'Balance',
    defaults: { kind: 'balance' },
    fields: [],
    summary: () => 'sky grey · white neutral',
    // Its anchors are every mixed filter's pooled stats, which only measured float data has.
    idle: (_, f) => (f.mixMeasured ? null : "needs every filter's float data"),
};
