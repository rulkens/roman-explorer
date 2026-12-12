import type { AladinInstance } from 'aladin-lite';
import { expect, test, vi } from 'vitest';
import { makeGotoName } from '../../src/services/skyAdapter/aladin/gotoName';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

type Callbacks = { success: (raDec: Vec2) => void; error: () => void };

test('a superseded lookup that answers late puts the view back on the newest answer', async () => {
    const pending: Callbacks[] = [];
    const gotoRaDec = vi.fn();
    const aladin = {
        gotoObject: (_name: string, callbacks: Callbacks) => pending.push(callbacks),
        gotoRaDec,
    } as unknown as AladinInstance;
    const goto = makeGotoName(aladin);

    goto('slow');
    const newest = goto('fast');
    pending[1].success([10, 20]);
    await newest;
    pending[0].success([300, -5]);

    expect(gotoRaDec).toHaveBeenLastCalledWith(10, 20);
});

test('a late answer after a newer lookup failed puts the view back where it was', async () => {
    const pending: Callbacks[] = [];
    const gotoRaDec = vi.fn();
    const aladin = {
        gotoObject: (_name: string, callbacks: Callbacks) => pending.push(callbacks),
        gotoRaDec,
        getRaDec: () => [5, 6],
    } as unknown as AladinInstance;
    const goto = makeGotoName(aladin);

    goto('slow');
    const failing = goto('nothing');
    pending[1].error();
    await expect(failing).rejects.toBeUndefined();
    pending[0].success([300, -5]);

    expect(gotoRaDec).toHaveBeenLastCalledWith(5, 6);
});
