import type { Action } from '@reduxjs/toolkit';
import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import { runSaga } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { BuildProgressSource } from '../../src/@types/levels/build/BuildProgressSource';
import { buildArrived, buildsWatched } from '../../src/store/builds/actions';
import { followBuildsSaga } from '../../src/store/builds/watchBuildsSaga/followBuildsSaga';

const build = (fileSetName: string, read: number): CoaddBuild => ({
    fileSetName,
    phase: 'running',
    stage: 'source',
    read,
    total: 100,
    stageDone: 0,
    reason: null,
});

function follow(coadds: string[]) {
    const sent = { onBuild: (_: CoaddBuild) => {} };
    const unsubscribe = vi.fn();
    const source: BuildProgressSource = {
        subscribe: vi.fn((_, onBuild) => {
            sent.onBuild = onBuild;
            return unsubscribe;
        }),
        whenSettled: vi.fn(),
    };
    const actions: Action[] = [];
    const task = runSaga(
        {
            dispatch: (action: Action) => void actions.push(action),
            context: { buildProgressSource: source },
        },
        followBuildsSaga,
        coadds,
    );
    return { source, sent, unsubscribe, actions, task };
}

test("followBuildsSaga watches the plan's coadds and forwards events", () => {
    const { source, sent, actions, task } = follow(['a', 'b']);

    sent.onBuild(build('a', 10));
    sent.onBuild(build('b', 20));

    expect(source.subscribe).toHaveBeenCalledWith(['a', 'b'], expect.any(Function));
    expect(actions).toEqual([
        buildsWatched(['a', 'b']),
        buildArrived(build('a', 10)),
        buildArrived(build('b', 20)),
    ]);
    task.cancel();
});

test('cancelling followBuildsSaga unsubscribes', () => {
    const { unsubscribe, task } = follow(['a']);
    expect(unsubscribe).not.toHaveBeenCalled();

    task.cancel();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
});
