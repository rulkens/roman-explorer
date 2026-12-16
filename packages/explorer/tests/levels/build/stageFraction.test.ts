import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import { expect, test } from 'vitest';
import { stageFraction } from '../../../src/utils/levels/stageFraction';

const build = (patch: Partial<CoaddBuild>): CoaddBuild => ({
    fileSetName: 'a',
    phase: 'running',
    stage: 'source',
    read: 0,
    total: 0,
    stageDone: 0,
    reason: null,
    ...patch,
});

test('stageFraction is 1 past a stage, a byte fraction in source, 0 before', () => {
    const reading = build({ read: 30, total: 120 });
    expect(stageFraction(reading, 'source')).toBe(0.25);
    expect(stageFraction(reading, 'verify')).toBe(0);
    // The block index is not parsed yet.
    expect(stageFraction(build({ read: 0, total: 0 }), 'source')).toBe(0);

    const masking = build({ stage: 'mask', read: 120, total: 120 });
    expect(stageFraction(masking, 'source')).toBe(1);
    expect(stageFraction(masking, 'verify')).toBe(1);
    expect(stageFraction(masking, 'mask')).toBe(0);
    expect(stageFraction(masking, 'bin')).toBe(0);

    expect(stageFraction(build({ phase: 'done', stage: null }), 'bin')).toBe(1);
    expect(stageFraction(build({ phase: 'queued', stage: null }), 'source')).toBe(0);
    const failedInSource = build({ phase: 'failed', read: 60, total: 120, reason: 'x' });
    expect(stageFraction(failedInSource, 'source')).toBe(0);
});

test('stageFraction follows the visits done in verify and stack', () => {
    expect(stageFraction(build({ stage: 'stack', stageDone: 0.5 }), 'stack')).toBe(0.5);
    expect(stageFraction(build({ stage: 'stack', stageDone: 0.5 }), 'verify')).toBe(1);
    expect(stageFraction(build({ stage: 'verify', stageDone: 0.25 }), 'stack')).toBe(0);
});
