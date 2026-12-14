import { expect, test } from 'vitest';
import { formatViewHash } from '../../../src/utils/viewHash/formatViewHash';
import { parseViewHash } from '../../../src/utils/viewHash/parseViewHash';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

test('format then parse gives the view back within the address-bar precision', () => {
    const view = {
        center: [141.1823456, -26.7512345] as Vec2,
        fovDeg: 0.5123456,
        rotationDeg: 51.5456,
    };
    const back = parseViewHash(formatViewHash('', view))!;
    expect(back.center[0]).toBeCloseTo(141.1823, 4);
    expect(back.center[1]).toBeCloseTo(-26.7512, 4);
    expect(back.fovDeg).toBe(0.512);
    expect(back.rotationDeg).toBe(51.5);
});

test('other params survive, in place, and an old view is replaced', () => {
    const hash = formatViewHash('#debug&ra=1&dec=2&fov=3&x=y', {
        center: [10, 20],
        fovDeg: 90,
        rotationDeg: 0,
    });
    expect(hash).toBe('#debug&x=y&ra=10&dec=20&fov=90');
});

test('a ra that rounds up to 360 wraps to 0 and the fov is held in the link range', () => {
    expect(
        parseViewHash(formatViewHash('', { center: [359.99999, 0], fovDeg: 1000, rotationDeg: 0 })),
    ).toEqual({
        center: [0, 0],
        fovDeg: 360,
        rotationDeg: 0,
    });
    expect(
        parseViewHash(formatViewHash('', { center: [1, 0], fovDeg: 1e-9, rotationDeg: 0 })),
    ).not.toBeNull();
});

test('rot is written only when the view is turned, folded into (-180, 180], negative kept', () => {
    const at = (rotationDeg: number) =>
        formatViewHash('', { center: [1, 2], fovDeg: 1, rotationDeg });
    expect(at(0)).toBe('#ra=1&dec=2&fov=1');
    expect(at(0.04)).toBe('#ra=1&dec=2&fov=1');
    expect(at(-51.5183)).toBe('#ra=1&dec=2&fov=1&rot=-51.5');
    expect(at(190)).toBe('#ra=1&dec=2&fov=1&rot=-170');
    expect(at(-180)).toBe('#ra=1&dec=2&fov=1&rot=180');
    expect(at(359.97)).toBe('#ra=1&dec=2&fov=1');
});

test('an old rot is dropped when the view is no longer turned', () => {
    const hash = formatViewHash('#ra=1&dec=2&fov=1&rot=30', {
        center: [1, 2],
        fovDeg: 1,
        rotationDeg: 0,
    });
    expect(hash).toBe('#ra=1&dec=2&fov=1');
});
