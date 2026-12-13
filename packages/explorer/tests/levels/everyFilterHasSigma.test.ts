import { expect, test } from 'vitest';
import { everyFilterHasSigma } from '../../src/utils/levels/everyFilterHasSigma';

test('noise softening is available only when every mixed filter has a pooled σ', () => {
    const sigmas = { F158: [[0.2, 0.3]], F062: [[]] };
    expect(everyFilterHasSigma(sigmas, ['F158'])).toBe(true);
    expect(everyFilterHasSigma(sigmas, ['F158', 'F062'])).toBe(false);
    expect(everyFilterHasSigma(sigmas, ['F158', 'F184'])).toBe(false);
});
