import { expect, test } from 'vitest';
import { formatViewHash } from '../../../src/utils/sky/url/formatViewHash';
import { parseViewHash } from '../../../src/utils/sky/url/parseViewHash';

test('format then parse gives the view back within the address-bar precision', () => {
    const view = { center: [141.1823456, -26.7512345] as [number, number], fovDeg: 0.5123456 };
    const back = parseViewHash(formatViewHash('', view))!;
    expect(back.center[0]).toBeCloseTo(141.1823, 4);
    expect(back.center[1]).toBeCloseTo(-26.7512, 4);
    expect(back.fovDeg).toBe(0.512);
});

test('other params survive, in place, and an old view is replaced', () => {
    const hash = formatViewHash('#debug&ra=1&dec=2&fov=3&x=y', { center: [10, 20], fovDeg: 90 });
    expect(hash).toBe('#debug&x=y&ra=10&dec=20&fov=90');
});

test('a ra that rounds up to 360 wraps to 0 and the fov is held in the link range', () => {
    expect(parseViewHash(formatViewHash('', { center: [359.99999, 0], fovDeg: 1000 }))).toEqual({
        center: [0, 0],
        fovDeg: 360,
    });
    expect(parseViewHash(formatViewHash('', { center: [1, 0], fovDeg: 1e-9 }))).not.toBeNull();
});
