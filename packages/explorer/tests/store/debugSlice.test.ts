import { expect, test } from 'vitest';
import debugReducer, { debugOpened } from '../../src/store/debug/debugSlice';

test('opening the panel keeps it open when it already is', () => {
    expect(debugReducer({ open: true }, debugOpened())).toEqual({ open: true });
    expect(debugReducer({ open: false }, debugOpened())).toEqual({ open: true });
});
