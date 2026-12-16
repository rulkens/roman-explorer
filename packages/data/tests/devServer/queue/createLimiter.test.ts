import { expect, test } from 'vitest';
import { createLimiter } from '../../../src/devServer/levels/createLimiter';

/** A task that runs until released, logging its start. */
function gated(log: string[], name: string) {
    let release!: () => void;
    const done = new Promise<void>((resolve) => (release = resolve));
    return { task: async () => (log.push(name), done), release };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('a task waits until its cost fits the budget, first come first served, a cost past it runs alone', async () => {
    const limited = createLimiter(4);
    const log: string[] = [];
    const [big, small, huge, last] = ['big', 'small', 'huge', 'last'].map((n) => gated(log, n));
    const runs = [
        limited(big.task, 3),
        limited(small.task, 1),
        limited(huge.task, 15), // clamped to the whole budget
        limited(last.task, 1), // behind huge, though it would fit
    ];
    await settle();
    expect(log).toEqual(['big', 'small']);
    big.release();
    await settle();
    expect(log).toEqual(['big', 'small']);
    small.release();
    await settle();
    expect(log).toEqual(['big', 'small', 'huge']);
    huge.release();
    await settle();
    expect(log).toEqual(['big', 'small', 'huge', 'last']);
    last.release();
    await Promise.all(runs);
});
