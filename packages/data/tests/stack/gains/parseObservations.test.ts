import { expect, test } from 'vitest';
import { parseObservations } from '../../../src/utils/stack/gains/parseObservations';

test('parseObservations reads the constants line and each pair', () => {
    const pair = { pair: 'p1', observations: [{ a: 'x', b: 'y', d: 0.1, w: 5 }] };
    const text = `{"constants":{"K":1}}\n${JSON.stringify(pair)}\n`;
    expect(parseObservations(text)).toEqual({ constants: '{"K":1}', pairs: [pair] });
});

test('parseObservations refuses a file without constants', () => {
    expect(() => parseObservations('{"pair":"p"}\n')).toThrow(/constants/);
});
