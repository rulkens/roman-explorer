import type { AladinInstance } from 'aladin-lite';
import { expect, test } from 'vitest';
import { guardPix2world } from '../../src/services/skyAdapter/aladin/guardPix2world';

test('off the projection pix2world returns nothing instead of throwing; on it, all arguments reach Aladin', () => {
    const aladin = {
        pix2world(...args: unknown[]) {
            if ((args[0] as number) < 0) throw new TypeError('undefined is not iterable');
            return args;
        },
    } as unknown as AladinInstance;
    guardPix2world(aladin);
    const withFrame = aladin.pix2world as (...args: unknown[]) => unknown;

    expect(aladin.pix2world(-1, 0)).toBeUndefined();
    expect(withFrame(5, 6, 'icrs')).toEqual([5, 6, 'icrs']);
});
