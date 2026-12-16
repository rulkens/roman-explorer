import { expect, test } from 'vitest';
import { divideByGain } from '../../../src/utils/stack/gains/divideByGain';
import { gainKeyOf } from '../../../src/utils/stack/gains/gainKeyOf';
import { inputGains } from '../../../src/utils/stack/gains/inputGains';

const member = (program: string, det: string) =>
    `r0${program}003001005001_0001_${det}_f158_cal.asdf`;

test('gainKeyOf reads program, filter and detector from an input name', () => {
    expect(gainKeyOf('r0108301003001001001_0001_wfi11_f158_cal.asdf')).toBe('1083/F158/WFI11');
    expect(gainKeyOf('r0102004003001005001_0004_wfi17_f158_cal.asdf')).toBe('1020/F158/WFI17');
    expect(() => gainKeyOf('foo.asdf')).toThrow();
});

test('inputGains gives a missing key gain 1 and names it once', () => {
    const absent = member('1020', 'wfi13');
    const present = member('1083', 'wfi11');
    const { gains, missing } = inputGains([absent, present, absent], { '1083/F158/WFI11': 0.95 });
    expect(gains).toEqual([1, 0.95, 1]);
    expect(missing).toEqual(['1020/F158/WFI13']);
});

test('divideByGain divides a two-input pixel by the mean of its gains', () => {
    const data = new Float32Array([10, 10, 10, NaN]);
    divideByGain({ data, context: new Uint32Array([1, 2, 3, 1]), planes: 1 }, [0.9, 1.1]);
    expect(data[0]).toBeCloseTo(11.1111, 3);
    expect(data[1]).toBeCloseTo(9.0909, 3);
    expect(data[2]).toBe(10);
    expect(data[3]).toBeNaN();
});

test('divideByGain refuses a context input past the members', () => {
    const science = { data: new Float32Array([10]), context: new Uint32Array([4]), planes: 1 };
    expect(() => divideByGain(science, [1, 1])).toThrow();
});
