import type { AladinInstance } from 'aladin-lite';
import { expect, test } from 'vitest';
import { keepPanStart } from '../../src/services/skyAdapter/aladin/keepPanStart';

test('pans set within one frame keep the first start and take the last end; clearing resets', () => {
    const view: { pan: unknown } = { pan: null };
    keepPanStart({ view } as unknown as AladinInstance);

    view.pan = { s1: 'a', s2: 'b' };
    view.pan = { s1: 'b', s2: 'c' };
    expect(view.pan).toEqual({ s1: 'a', s2: 'c' });

    view.pan = null;
    expect(view.pan).toBeNull();
    view.pan = { s1: 'x', s2: 'y' };
    expect(view.pan).toEqual({ s1: 'x', s2: 'y' });
});
