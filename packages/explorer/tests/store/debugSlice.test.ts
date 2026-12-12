import { expect, test } from 'vitest';
import { debugOpened } from '../../src/store/debug/actions';
import { debugSlice } from '../../src/store/debug/debugSlice';

test('opening the panel keeps it open when it already is', () => {
    expect(debugSlice.reducer({ open: true }, debugOpened())).toEqual({ open: true });
    expect(debugSlice.reducer({ open: false }, debugOpened())).toEqual({ open: true });
});
