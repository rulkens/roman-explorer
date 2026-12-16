import { expect, test } from 'vitest';
import type { InventoryRow } from '../../src/@types/skycells/InventoryRow';
import { VISIT_RULES } from '../../src/skycells.constants';

function row(overrides: Partial<InventoryRow>): InventoryRow {
    return {
        fileSetName: 'r1_p_v1_142p27x59y40_f146',
        program: 1,
        program_title: 'P1',
        productLevel: '3, 4',
        optical_element: 'F146',
        exposure_time: 100,
        exposure_start_time: '2026-11-09T11:58:00',
        s_region: 'POLYGON ICRS  1 2 3 4 5 6 7 8',
        ...overrides,
    };
}

test('latestVisit ranks the later start first whatever its precision', () => {
    const later = row({ exposure_start_time: '2026-11-10T02:00:00' });
    const earlier = row({ exposure_start_time: '2026-11-09T11:58:00.5170000' });
    expect(VISIT_RULES.latest.order(later, earlier)).toBeLessThan(0);
    expect(VISIT_RULES.latest.order(earlier, later)).toBeGreaterThan(0);
});

test('latestVisit breaks a tied start by the longest exposure, then program', () => {
    const long = row({ exposure_time: 240 });
    const short = row({ exposure_time: 60 });
    expect(VISIT_RULES.latest.order(long, short)).toBeLessThan(0);
    expect(VISIT_RULES.latest.order(short, long)).toBeGreaterThan(0);
    const high = row({ program: 1020 });
    const low = row({ program: 1006 });
    expect(VISIT_RULES.latest.order(high, low)).toBeLessThan(0);
    expect(VISIT_RULES.latest.order(low, high)).toBeGreaterThan(0);
});

test('longestExposure is 0 only for a row against itself', () => {
    const a = row({ fileSetName: 'r1_p_v1_142p27x59y40_f146' });
    const b = row({ fileSetName: 'r1_p_v2_142p27x59y40_f146' });
    expect(VISIT_RULES.deepest.order(a, a)).toBe(0);
    expect(VISIT_RULES.deepest.order(a, b)).not.toBe(0);
    expect(Math.sign(VISIT_RULES.deepest.order(b, a))).toBe(
        -Math.sign(VISIT_RULES.deepest.order(a, b)),
    );
});
