import { expect, test } from 'vitest';
import type { PrepStageProgress } from '../../../src/@types/levels/build/PrepStageProgress';
import { prepTipText } from '../../../src/utils/levels/prepTipText';

const stage = (patch: Partial<PrepStageProgress>): PrepStageProgress => ({
    stage: 'source',
    fraction: 0,
    status: 'running',
    coaddsPast: 0,
    coaddsTotal: 12,
    read: 0,
    total: 0,
    sizesKnown: true,
    reason: null,
    ...patch,
});

test('source with every size known reads bytes of total', () => {
    const p = stage({ read: 120e6, total: 340e6, coaddsPast: 3 });
    expect(prepTipText(p)).toBe('120 of 340 MB · 3 of 12 coadds');
});

test('source with a size unknown reads the known part only, with a decimal under 10 MB', () => {
    const p = stage({ read: 4.25e6, total: 80e6, sizesKnown: false, coaddsPast: 1 });
    expect(prepTipText(p)).toBe('4.3 MB so far · 1 of 12 coadds');
});

test('another stage counts coadds', () => {
    const p = stage({ stage: 'mask', coaddsPast: 7, read: 5e6, total: 9e6 });
    expect(prepTipText(p)).toBe('7 of 12 coadds');
});

test('pending with nothing past waits', () => {
    expect(prepTipText(stage({ status: 'pending' }))).toBe('Waiting · 0 of 12 coadds');
});

test('a failure appends its reason', () => {
    const p = stage({
        status: 'failed',
        coaddsPast: 2,
        read: 20e6,
        total: 40e6,
        reason: 'no file',
    });
    expect(prepTipText(p)).toBe('20 of 40 MB · 2 of 12 coadds · failed: no file');
});
