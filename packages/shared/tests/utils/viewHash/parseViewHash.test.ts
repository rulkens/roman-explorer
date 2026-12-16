import { expect, test } from 'vitest';
import { parseViewHash } from '../../../src/utils/viewHash/parseViewHash';

test('reads ra, dec and fov, with or without the leading #', () => {
    const view = { center: [141.18, 26.75], fovDeg: 0.5, rotationDeg: 0 };
    expect(parseViewHash('#ra=141.18&dec=26.75&fov=0.5')).toEqual(view);
    expect(parseViewHash('fov=0.5&dec=26.75&ra=141.18')).toEqual(view);
});

test('anything missing, blank, non-numeric or out of range is no link', () => {
    for (const hash of [
        '',
        '#ra=1&dec=2',
        '#ra=&dec=2&fov=1',
        '#ra=x&dec=2&fov=1',
        '#ra=360&dec=0&fov=1',
        '#ra=-1&dec=0&fov=1',
        '#ra=1&dec=91&fov=1',
        '#ra=1&dec=2&fov=0',
        '#ra=1&dec=2&fov=361',
    ]) {
        expect(parseViewHash(hash), hash).toBeNull();
    }
});

test('rot is optional, read in degrees and folded into (-180, 180]', () => {
    const at = (rot: string) => parseViewHash(`#ra=1&dec=2&fov=1${rot}`)?.rotationDeg;
    expect(at('')).toBe(0);
    expect(at('&rot=-51.5')).toBe(-51.5);
    expect(at('&rot=190')).toBe(-170);
    expect(at('&rot=-180')).toBe(180);
});

test('a rot that is not a number is no link', () => {
    for (const rot of ['', 'x', 'Infinity'])
        expect(parseViewHash(`#ra=1&dec=2&fov=1&rot=${rot}`)).toBeNull();
});
