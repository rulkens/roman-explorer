import { expect, test } from 'vitest';
import { parseObservations } from '../../../src/utils/stack/gains/parseObservations';

test('parseObservations reads the constants line and each pair', () => {
    const pair = {
        pair: 'p1',
        observations: [{ a: 'x', b: 'y', bins: [{ x: 1.5, y: 1.4, n: 40, ex: 0.01, ey: 0.01 }] }],
    };
    const text = `{"constants":{"K":1}}\n${JSON.stringify(pair)}\n`;
    expect(parseObservations(text)).toEqual({ constants: '{"K":1}', pairs: [pair] });
});

test('parseObservations refuses a file without constants', () => {
    expect(() => parseObservations('{"pair":"p"}\n')).toThrow(/constants/);
});

test('parseObservations ignores a cut-off last line but not a bad one before it', () => {
    const head = '{"constants":{"K":1}}\n';
    const ok = '{"pair":"p1","observations":[]}\n';
    expect(parseObservations(`${head}${ok}{"pair":"p2","obs`).pairs).toHaveLength(1);
    expect(() => parseObservations(`${head}{"pair":"p2","obs\n${ok}`)).toThrow();
});
