import { afterEach, expect, test, vi } from 'vitest';
import { createBuildQueue } from '../../src/devServer/levels/buildQueue';
import type { CoaddRef } from '../../src/@types/levels/CoaddRef';
import type { LevelManifest } from '../../src/@types/levels/LevelManifest';
import { QUEUED_BUILD_STALE_MS, RETRY_AFTER_S } from '../../src/devServer/levels/levels.constants';

/** A fake build per call, settled by hand; `started` lists the coadds in the order builds began. */
function deferredBuilds() {
    const started: string[] = [];
    const depths: number[] = [];
    const finish = new Map<string, () => void>();
    const build = (coadd: CoaddRef, finestLevel: number) =>
        new Promise<LevelManifest>((resolve) => {
            started.push(coadd.fileSetName);
            depths.push(finestLevel);
            finish.set(coadd.fileSetName, () => resolve({ coadd } as LevelManifest));
        });
    return { build, started, depths, finish: (name: string) => finish.get(name)!() };
}

const coadd = (fileSetName: string): CoaddRef => ({ program: 1020, fileSetName });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const keep = () => {};

afterEach(() => void vi.useRealTimers());

test('two concurrent requests build once', async () => {
    const { build, started, finish } = deferredBuilds();
    const queue = createBuildQueue(build, 3, keep);
    const first = queue.ensure(coadd('a'), 0);
    const second = queue.ensure(coadd('a'), 0);
    await settle();
    expect(started).toEqual(['a']);
    finish('a');
    expect(await second).toBe(await first);
});

test('a fourth build waits until one finishes', async () => {
    const { build, started, finish } = deferredBuilds();
    const queue = createBuildQueue(build, 3, keep);
    ['a', 'b', 'c', 'd'].forEach((name) => queue.ensure(coadd(name), 0));
    await settle();
    expect(started).toEqual(['a', 'b', 'c']);

    finish('b');
    await settle();
    expect(started).toEqual(['a', 'b', 'c', 'd']);
});

test('a failed build is forgotten, so the next request builds again', async () => {
    let calls = 0;
    const queue = createBuildQueue(
        async () => {
            calls++;
            throw new Error('S3 said no');
        },
        3,
        keep,
    );
    await expect(queue.ensure(coadd('a'), 0)).rejects.toThrow('S3 said no');
    await expect(queue.ensure(coadd('a'), 0)).rejects.toThrow('S3 said no');
    expect(calls).toBe(2);
});

test('when a slot frees, the most recently asked queued build starts first', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { build, started, finish } = deferredBuilds();
    const queue = createBuildQueue(build, 1, keep);
    queue.ensure(coadd('a'), 0);
    queue.ensure(coadd('b'), 0);
    vi.advanceTimersByTime(1000);
    queue.ensure(coadd('c'), 0);
    vi.advanceTimersByTime(1000);
    queue.ensure(coadd('b'), 0);
    finish('a');
    await settle();
    expect(started).toEqual(['a', 'b']);
    finish('b');
    await settle();
    expect(started).toEqual(['a', 'b', 'c']);
});

test('an older ask still polled every RETRY_AFTER_S starts before a newer one that stopped', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { build, started, finish } = deferredBuilds();
    const queue = createBuildQueue(build, 1, keep);
    queue.ensure(coadd('running'), 0);
    queue.ensure(coadd('near'), 0);
    vi.advanceTimersByTime(1000);
    // Asked once, then panned away from: its asker aborted and polls no more.
    queue.ensure(coadd('far'), 0);
    vi.advanceTimersByTime(RETRY_AFTER_S * 1000 - 1000);
    queue.ensure(coadd('near'), 0);
    finish('running');
    await settle();
    expect(started).toEqual(['running', 'near']);
});

test('a queued build nobody asked for within the stale window is dropped, never started, and reported', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { build, started, finish } = deferredBuilds();
    const dropped: string[] = [];
    const queue = createBuildQueue(build, 1, (name) => dropped.push(name));
    queue.ensure(coadd('a'), 0);
    const stale = queue.ensure(coadd('b'), 0);
    vi.advanceTimersByTime(QUEUED_BUILD_STALE_MS + 1);
    finish('a');
    await expect(stale).rejects.toThrow();
    expect(started).toEqual(['a']);
    expect(dropped).toEqual(['b']);

    queue.ensure(coadd('b'), 0);
    await settle();
    expect(started).toEqual(['a', 'b']);
});

test('asking again keeps a queued build in line', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { build, started, finish } = deferredBuilds();
    const queue = createBuildQueue(build, 1, keep);
    queue.ensure(coadd('a'), 0);
    queue.ensure(coadd('b'), 0);
    vi.advanceTimersByTime(QUEUED_BUILD_STALE_MS - 1);
    queue.ensure(coadd('b'), 0);
    vi.advanceTimersByTime(QUEUED_BUILD_STALE_MS - 1);
    finish('a');
    await settle();
    expect(started).toEqual(['a', 'b']);
});

test('a queued build asked again for a finer level builds down to it; a running one keeps its own', async () => {
    const { build, started, depths, finish } = deferredBuilds();
    const queue = createBuildQueue(build, 1, keep);
    queue.ensure(coadd('a'), 3);
    queue.ensure(coadd('b'), 3);
    queue.ensure(coadd('a'), 0);
    queue.ensure(coadd('b'), 0);
    finish('a');
    await settle();
    expect(started).toEqual(['a', 'b']);
    expect(depths).toEqual([3, 0]);
});
