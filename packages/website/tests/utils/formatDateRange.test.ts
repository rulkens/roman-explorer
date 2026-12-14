import { expect, test } from 'vitest';
import { formatDateRange } from '../../src/utils/format/formatDateRange';

test('formatDateRange joins a range within one year', () => {
    expect(formatDateRange('2026-09-30', '2026-10-08')).toBe('30 Sep – 8 Oct 2026');
});

test('formatDateRange prints one date for a one-day program', () => {
    expect(formatDateRange('2026-10-08', '2026-10-08')).toBe('8 Oct 2026');
});

test('formatDateRange gives both years across a new year', () => {
    expect(formatDateRange('2026-12-30', '2027-01-02')).toBe('30 Dec 2026 – 2 Jan 2027');
});
