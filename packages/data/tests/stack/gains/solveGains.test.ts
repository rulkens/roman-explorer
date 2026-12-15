import { expect, test } from 'vitest';
import { solveGains } from '../../../src/utils/stack/gains/solveGains';
import { implausibleGains } from '../../../src/utils/stack/gains/implausibleGains';

const edge = (a: string, b: string, ga: number, gb: number) => ({
    a,
    b,
    d: Math.log(ga / gb),
    w: 100,
    cells: 1,
    chi2: 1,
});

test('solveGains recovers three detectors gains up to the gauge', () => {
    const g = { A: 0.95, B: 1.0, C: 1.05 };
    const { gains, groups } = solveGains([
        edge('A', 'B', g.A, g.B),
        edge('C', 'B', g.C, g.B),
        edge('A', 'C', g.A, g.C),
    ]);
    expect(gains.A / gains.B).toBeCloseTo(0.95, 9);
    expect(gains.C / gains.B).toBeCloseTo(1.05, 9);
    expect(Math.log(gains.A) + Math.log(gains.B) + Math.log(gains.C)).toBeCloseTo(0, 9);
    expect(groups).toBe(1);
    expect(solveGains([edge('A', 'B', 0.95, 1), edge('X', 'Y', 1.1, 1)]).groups).toBe(2);
});

test('implausibleGains lists a gain past the bound and not one inside it', () => {
    expect(implausibleGains({ A: 1.2, B: 1.1, C: 1 })).toEqual(['A']);
});
