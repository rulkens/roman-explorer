import { expect, test } from 'vitest';
import { createBuildQueue } from '../../src/devServer/levels/buildQueue';
import type { CoaddRef } from '../../src/@types/levels/CoaddRef';
import type { LevelManifest } from '../../src/@types/levels/LevelManifest';

/** A fake build per call, settled by hand; `started` lists the coadds in the order builds began. */
function deferredBuilds() {
    const started: string[] = [];
    const finish = new Map<string, () => void>();
    const build = (coadd: CoaddRef) =>
        new Promise<LevelManifest>((resolve) => {
            started.push(coadd.fileSetName);
            finish.set(coadd.fileSetName, () => resolve({ coadd } as LevelManifest));
        });
    return { build, started, finish: (name: string) => finish.get(name)!() };
}

const coadd = (fileSetName: string): CoaddRef => ({ program: 1020, fileSetName });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('two concurrent requests build once', async () => {
    const { build, started, finish } = deferredBuilds();
    const queue = createBuildQueue(build, 3);
    const first = queue.ensure(coadd('a'), 0);
    const second = queue.ensure(coadd('a'), 0);
    await settle();
    expect(started).toEqual(['a']);
    finish('a');
    expect(await second).toBe(await first);
});

test('a fourth build waits until one finishes', async () => {
    const { build, started, finish } = deferredBuilds();
    const queue = createBuildQueue(build, 3);
    ['a', 'b', 'c', 'd'].forEach((name) => queue.ensure(coadd(name), 0));
    await settle();
    expect(started).toEqual(['a', 'b', 'c']);

    finish('b');
    await settle();
    expect(started).toEqual(['a', 'b', 'c', 'd']);
});

test('a failed build is forgotten, so the next request builds again', async () => {
    let calls = 0;
    const queue = createBuildQueue(async () => {
        calls++;
        throw new Error('S3 said no');
    }, 3);
    await expect(queue.ensure(coadd('a'), 0)).rejects.toThrow('S3 said no');
    await expect(queue.ensure(coadd('a'), 0)).rejects.toThrow('S3 said no');
    expect(calls).toBe(2);
});
