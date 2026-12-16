import { expect, test } from 'vitest';
import { programTitle } from '../../../src/utils/skycells/programs/programTitle';

test('programTitle strips the CAR prefix in each spelling', () => {
    expect(programTitle(['CAR-916.5: Orion Nebula/Trapezium Cluster'])).toEqual({
        title: 'Orion Nebula/Trapezium Cluster',
        car: 'CAR-916.5',
    });
    expect(programTitle(['CAR 141: WFI Spectrophotometric Response'])).toEqual({
        title: 'WFI Spectrophotometric Response',
        car: 'CAR-141',
    });
    expect(programTitle(['CAR171 - Ghosts and Scattered light'])).toEqual({
        title: 'Ghosts and Scattered light',
        car: 'CAR-171',
    });
    expect(programTitle(['CAR-094 WFI Science Monitor'])).toEqual({
        title: 'WFI Science Monitor',
        car: 'CAR-094',
    });
});

test('programTitle keeps a title with no CAR prefix', () => {
    expect(programTitle(['WFI Bandpass Uniformity'])).toEqual({
        title: 'WFI Bandpass Uniformity',
        car: null,
    });
});

test('programTitle collapses doubled spaces', () => {
    expect(programTitle(['CAR-144: Edge/Trace mapping,  PSF']).title).toBe(
        'Edge/Trace mapping, PSF',
    );
});

test('programTitle skips the WFI_IMAGING placeholder', () => {
    expect(programTitle(['WFI_IMAGING', 'CAR-170: Straylight From Sky']).title).toBe(
        'Straylight From Sky',
    );
});

test('programTitle repairs the mis-encoded dash', () => {
    expect(programTitle(['CAR-095 WFI Defocus Guiding â?? with ACM moves - CAR-95']).title).toBe(
        'WFI Defocus Guiding – with ACM moves - CAR-95',
    );
});
