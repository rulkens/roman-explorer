import { expect, test } from 'vitest';
import type { InventoryRow } from '../../../src/@types/skycells/InventoryRow';
import { buildProgram } from '../../../src/utils/skycells/programs/buildProgram';

const REGION = 'POLYGON ICRS  83.82 -5.42 83.86 -5.42 83.86 -5.38 83.82 -5.38';

function row(fileSetName: string, overrides: Partial<InventoryRow> = {}): InventoryRow {
    return {
        fileSetName,
        program: 1083,
        program_title: 'CAR-916.5: Orion Nebula/Trapezium Cluster',
        productLevel: '1, 2',
        optical_element: 'F158',
        exposure_start_time: '2026-10-08T03:00:00.0000000',
        exposure_time: 294,
        s_region: REGION,
        ...overrides,
    };
}

const DETECTOR_ROWS = [
    row('r0108301001001001001_0001_wfi01_f158', { exposure_start_time: '2026-10-08T01:00:00.0' }),
    row('r0108301001001001001_0001_wfi02_f158'),
    row('r0108301001001001001_0002_wfi01_f158'),
    row('r0108301001001001002_0001_wfi01_f062', {
        optical_element: 'F062',
        exposure_start_time: '2026-09-30T22:00:00.0',
    }),
];

test('buildProgram counts visits and exposures from L1/L2 names, across detectors', () => {
    const program = buildProgram(1083, DETECTOR_ROWS);
    expect(program.visits).toBe(2);
    expect(program.exposures).toBe(3);
    expect([program.firstDate, program.lastDate]).toEqual(['2026-09-30', '2026-10-08']);
    expect(program.elements).toEqual(['F062', 'F158']);
    expect(program.car).toBe('CAR-916.5');
});

test('buildProgram gives a detector-only program no fields', () => {
    const program = buildProgram(1083, DETECTOR_ROWS);
    expect(program.fields).toEqual([]);
    expect(program.skycells).toBe(0);
});

test('buildProgram makes a field from its L3 coadds', () => {
    const coadd = row('r01083_p_v01001001001001_084m05x10y20_f158', { productLevel: '3, 4' });
    const program = buildProgram(1083, [...DETECTOR_ROWS, coadd]);
    expect(program.skycells).toBe(1);
    expect(program.fields).toHaveLength(1);
    const [field] = program.fields;
    expect(field.centre[0]).toBeCloseTo(83.84, 2);
    expect(field.centre[1]).toBeCloseTo(-5.4, 2);
    expect(field.filters).toEqual(['F158']);
    expect(field.thumb).toBe(coadd.fileSetName);
});

test('buildProgram reads PI and category only where a row carries them', () => {
    expect(buildProgram(1083, DETECTOR_ROWS).pi).toBeNull();
    const crawled = DETECTOR_ROWS.map((r) => ({
        ...r,
        investigator_name: 'Bellini, Andrea',
        program_category: 'COM',
        program_subcategory: 'WFI',
    }));
    const program = buildProgram(1083, crawled);
    expect(program.pi).toBe('Bellini, Andrea');
    expect(program.category).toBe('COM · WFI');
});
