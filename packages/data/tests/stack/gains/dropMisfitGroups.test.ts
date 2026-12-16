import { expect, test } from 'vitest';
import { dropMisfitGroups } from '../../../src/utils/stack/gains/dropMisfitGroups';

test('dropMisfitGroups drops a whole group for one key past the bound and keeps a clean group', () => {
    const gains = { B: 0.98, A: 1.2, C: 1.05, D: 0.95 };
    const { gains: kept, misfits } = dropMisfitGroups(gains, { A: 0, B: 0, C: 1, D: 1 });
    expect(kept).toEqual({ C: 1.05, D: 0.95 });
    expect(misfits).toEqual([['A', 'B']]);
});
