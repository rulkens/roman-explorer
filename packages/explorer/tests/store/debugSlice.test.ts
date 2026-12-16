import { expect, test } from 'vitest';
import { debugOpened } from '../../src/store/debug/actions';
import { DEBUG_INITIAL_STATE } from '../../src/store/debug/debug.constants';
import { debugSlice } from '../../src/store/debug/debugSlice';

test('opening the panel keeps it open when it already is', () => {
    const closed = { ...DEBUG_INITIAL_STATE, open: false };
    expect(debugSlice.reducer(DEBUG_INITIAL_STATE, debugOpened()).open).toBe(true);
    expect(debugSlice.reducer(closed, debugOpened()).open).toBe(true);
});
