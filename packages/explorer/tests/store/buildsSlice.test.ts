import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import { expect, test } from 'vitest';
import { buildsWatched } from '../../src/store/builds/actions';
import { buildsSlice } from '../../src/store/builds/buildsSlice';

const done: CoaddBuild = {
    fileSetName: 'a',
    phase: 'done',
    stage: null,
    read: 0,
    total: 0,
    stageDone: 0,
    reason: null,
};

test('buildsWatched keeps a name still watched, adds new ones idle and drops the rest', () => {
    const before = { a: done, b: { ...done, fileSetName: 'b' } };

    const after = buildsSlice.reducer(before, buildsWatched(['a', 'c']));

    expect(after).toEqual({
        a: done,
        c: {
            fileSetName: 'c',
            phase: 'idle',
            stage: null,
            read: 0,
            total: 0,
            stageDone: 0,
            reason: null,
        },
    });
});
