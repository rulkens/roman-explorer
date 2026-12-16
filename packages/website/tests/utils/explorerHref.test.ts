import { expect, test } from 'vitest';
import { explorerHref } from '../../src/utils/links/explorerHref';

test('explorerHref writes a root-relative explorer view link', () => {
    expect(explorerHref({ centre: [83.82211, -5.39111], fovDeg: 1.23456 })).toBe(
        '/#ra=83.8221&dec=-5.3911&fov=1.23',
    );
});
