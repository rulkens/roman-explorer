import type { AladinInstance } from 'aladin-lite';
import { expect, test, vi } from 'vitest';
import { makeGotoName } from '../../src/resources/skyAdapter/gotoName';

type Callbacks = { success: (raDec: [number, number]) => void; error: () => void };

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
