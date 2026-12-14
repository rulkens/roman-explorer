import { expect, test } from 'vitest';
import { coaddRefOf } from '../../src/utils/skycells/coaddRefOf';

test("coaddRefOf reads the program from the name's zero-padded prefix", () => {
    const fileSetName = 'r01083_p_v03005001004006_083m06x39y58_f158';
    expect(coaddRefOf(fileSetName)).toEqual({ program: 1083, fileSetName });
    expect(() => coaddRefOf('../etc')).toThrow(/not a coadd/);
});
