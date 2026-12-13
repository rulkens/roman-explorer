import type { StepDef } from '../../@types/recipe/editor/StepDef';

export const BALANCE_STEP: StepDef<'balance'> = {
    kind: 'balance',
    order: 8,
    required: false,
    label: 'Balance',
    defaults: { kind: 'balance' },
    fields: [],
    summary: () => 'sky grey · white neutral',
    // Its anchors are the pooled stats, which only measured float data has.
    idle: (_, f) => (f.sigmaAvailable ? null : 'needs float data · nothing balances yet'),
};
