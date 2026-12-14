import { expect, test } from 'vitest';
import type { SkycellsState } from '../../src/@types/store/slices/SkycellsState';
import { noticeFor } from '../../src/utils/skycells/noticeFor';

const idle = { status: 'idle', error: null } as const;
const state = (patch: Partial<SkycellsState>): SkycellsState => ({
    view: idle,
    area: idle,
    generation: 0,
    coverageError: null,
    ...patch,
});

test('noticeFor shows the view status when nothing failed', () => {
    expect(noticeFor(state({ view: { status: 'loading', error: null } }))).toEqual({
        status: 'loading',
        error: null,
    });
});

test('noticeFor prefers the coverage error, then the view error, then the area error', () => {
    const view = { status: 'error', error: 'v' } as const;
    const area = { status: 'error', error: 'a' } as const;
    expect(noticeFor(state({ coverageError: 'c', view, area })).error).toBe('c');
    expect(noticeFor(state({ view, area })).error).toBe('v');
    expect(noticeFor(state({ area })).error).toBe('a');
});
