import { expect, test } from 'vitest';
import { parseDebugHash } from '../../../src/utils/sky/url/parseDebugHash';

test('#debug is recognised alone and beside the view keys', () => {
    expect(parseDebugHash('#debug')).toBe(true);
    expect(parseDebugHash('debug')).toBe(true);
    expect(parseDebugHash('#ra=1&dec=2&fov=3&debug')).toBe(true);
});

test('no flag, no toolbar', () => {
    expect(parseDebugHash('')).toBe(false);
    expect(parseDebugHash('#ra=1&dec=2&fov=3')).toBe(false);
});
