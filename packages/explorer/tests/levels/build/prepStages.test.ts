import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import { expect, test } from 'vitest';
import { prepStages } from '../../../src/utils/levels/prepStages';

const build = (patch: Partial<CoaddBuild>): CoaddBuild => ({
    fileSetName: 'a',
    phase: 'idle',
    stage: null,
    read: 0,
    total: 0,
    stageDone: 0,
    reason: null,
    ...patch,
});

test('prepStages averages over coadds and marks a stage done only at 1', () => {
    const done = build({ fileSetName: 'a', phase: 'done', read: 100, total: 100 });
    const half = build({
        fileSetName: 'b',
        phase: 'running',
        stage: 'source',
        read: 50,
        total: 100,
    });

    const [source, verify, , , , bin] = prepStages([done, half])!;

    expect(source).toEqual({
        stage: 'source',
        fraction: 0.75,
        status: 'running',
        coaddsPast: 1,
        coaddsTotal: 2,
        read: 150,
        total: 200,
        sizesKnown: true,
        coaddsFailed: 0,
        reason: null,
    });
    expect([verify.fraction, verify.status, verify.coaddsPast]).toEqual([0.5, 'pending', 1]);
    expect(bin.status).toBe('pending');
    expect(prepStages([done])!.map(({ status }) => status)).toEqual([
        'done',
        'done',
        'done',
        'done',
        'done',
        'done',
    ]);
});

test('prepStages marks a stage failed and carries the reason', () => {
    const failed = build({
        fileSetName: 'a',
        phase: 'failed',
        stage: 'verify',
        reason: 'MD5 differs',
    });
    const done = build({ fileSetName: 'b', phase: 'done' });

    const [source, verify, mask] = prepStages([failed, done])!;

    expect([source.status, source.reason]).toEqual(['done', null]);
    expect(verify).toMatchObject({ status: 'failed', fraction: 0.5, reason: 'MD5 differs' });
    expect([mask.status, mask.reason]).toEqual(['pending', null]);
});

test('prepStages counts a coadd that failed before any stage as failed in source', () => {
    const early = build({ fileSetName: 'a', phase: 'failed', stage: null, reason: 'no file' });
    const late = build({ fileSetName: 'b', phase: 'failed', stage: 'source', reason: 'reset' });
    const [source, verify] = prepStages([early, late, build({ fileSetName: 'c' })])!;

    expect(source).toMatchObject({ status: 'failed', coaddsFailed: 2, reason: 'no file' });
    expect(verify.coaddsFailed).toBe(0);
});

test('prepStages knows the sizes only once every coadd not done has a total', () => {
    // A cached coadd arrives done with no total, and keeps it.
    const cached = build({ fileSetName: 'a', phase: 'done' });
    const cold = build({ fileSetName: 'b', phase: 'running', stage: 'source' });
    const [unknown] = prepStages([cached, cold])!;
    const [known] = prepStages([cached, { ...cold, total: 80 }])!;

    expect([unknown.sizesKnown, known.sizesKnown]).toEqual([false, true]);
});

test('prepStages is null for no coadds', () => {
    expect(prepStages([])).toBeNull();
});
