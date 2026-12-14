import { describe, expect, it, vi } from 'vitest';
import { comboLookup } from '../../../src/utils/stack/context/comboLookup';

describe('comboLookup', () => {
    it('calls valueOf once per combination and gives each pixel the value of its combination', () => {
        // Each new combination gets the next count, so a value names the call that made it.
        const valueOf = vi.fn<(key: string, inputs: number[]) => number>(() => valueOf.mock.calls.length);
        const lookup = comboLookup(new Uint32Array([1, 1, 2, 1, 3]), 1, 5, valueOf);
        expect([0, 1, 2, 3, 4].map(lookup)).toEqual([1, 1, 2, 1, 3]);
        expect(valueOf.mock.calls.map(([, inputs]) => inputs)).toEqual([[0], [1], [0, 1]]);
    });

    it('keys a two-plane pixel by both words', () => {
        const valueOf = vi.fn<(key: string, inputs: number[]) => number>(() => valueOf.mock.calls.length);
        // Two pixels, planes one after another: pixel 0 is words (1, 0), pixel 1 is (1, 1).
        const lookup = comboLookup(new Uint32Array([1, 1, 0, 1]), 2, 2, valueOf);
        expect(lookup(0)).not.toBe(lookup(1));
        expect(valueOf.mock.calls[1][1]).toEqual([0, 32]);
    });
});
