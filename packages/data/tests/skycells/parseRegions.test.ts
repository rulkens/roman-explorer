import { expect, test } from 'vitest';
import { parseRegions } from '../../src/utils/skycells/parseRegions';

test('parseRegions rejects an unknown visit rule', () => {
    const json = [{ name: 'LMC', centre: [80.9, -69.75], radiusDeg: 0.6, visit: 'lastest' }];
    expect(() => parseRegions(json)).toThrow(/LMC.*lastest/);
});
