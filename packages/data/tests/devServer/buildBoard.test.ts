import { expect, test } from 'vitest';
import { createBuildBoard } from '../../src/devServer/levels/buildBoard';
import type { CoaddBuild } from '../../src/@types/levels/build/CoaddBuild';

const name = 'r00001_p_v01001001001_r274dp63x31y80_f158';

test('buildBoard queued resets a failed entry', () => {
    const board = createBuildBoard();
    board.queued(name);
    board.stage(name, 'source');
    board.read(name, 40, 100);
    board.failed(name, 'S3 is down');
    board.queued(name);
    expect(board.get(name)).toEqual({
        fileSetName: name,
        phase: 'queued',
        stage: null,
        read: 0,
        total: 0,
        reason: null,
    });
});

test('buildBoard queued leaves a running build alone', () => {
    const board = createBuildBoard();
    board.queued(name);
    board.stage(name, 'source');
    board.read(name, 40, 100);
    board.queued(name);
    expect(board.get(name)).toMatchObject({ phase: 'running', stage: 'source', read: 40 });
});

test('buildBoard failed keeps the stage it stopped in', () => {
    const board = createBuildBoard();
    board.queued(name);
    board.running(name);
    board.stage(name, 'source');
    board.stage(name, 'verify');
    board.failed(name, 'MD5 mismatch');
    expect(board.get(name)).toMatchObject({
        phase: 'failed',
        stage: 'verify',
        reason: 'MD5 mismatch',
    });
});

test('buildBoard notifies subscribers with the whole entry', () => {
    const board = createBuildBoard();
    const seen: CoaddBuild[] = [];
    const unsubscribe = board.subscribe((build) => seen.push(build));
    board.queued(name);
    board.read(name, 5, 10);
    unsubscribe();
    board.done(name);
    expect(seen).toEqual([
        { fileSetName: name, phase: 'queued', stage: null, read: 0, total: 0, reason: null },
        { fileSetName: name, phase: 'queued', stage: null, read: 5, total: 10, reason: null },
    ]);
});

test('dropped puts a queued entry back to idle, so building() is false', () => {
    const board = createBuildBoard();
    board.queued(name);
    board.dropped(name);
    expect(board.building(name)).toBe(false);
    expect(board.get(name)).toEqual({
        fileSetName: name,
        phase: 'idle',
        stage: null,
        read: 0,
        total: 0,
        reason: null,
    });
});
