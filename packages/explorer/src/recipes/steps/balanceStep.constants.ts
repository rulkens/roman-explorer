import type { StepDef } from '../../@types/recipe/editor/StepDef';

export const BALANCE_STEP: StepDef<'balance'> = {
    kind: 'balance',
    order: 8,
    required: false,
    label: 'Balance',
    defaults: { kind: 'balance' },
    fields: [],
    summary: () => 'sky grey · white neutral',
    // Its anchors are every mixed filter's pooled stats, which only measured float data has.
    idle: (_, f) => (f.mixMeasured ? null : "waiting for every filter's float data"),
};
