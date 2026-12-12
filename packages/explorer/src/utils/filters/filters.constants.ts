import type { ImagingFilter } from '../../@types/filters/ImagingFilter';

/** Id order is band-centre order; F146 is the wide filter. */
export const IMAGING_FILTERS: ImagingFilter[] = [
    { id: 'F062', minUm: 0.48, maxUm: 0.76, peakM2: 2.3, wide: false },
    { id: 'F087', minUm: 0.76, maxUm: 0.977, peakM2: 2.7, wide: false },
    { id: 'F106', minUm: 0.927, maxUm: 1.192, peakM2: 2.75, wide: false },
    { id: 'F129', minUm: 1.131, maxUm: 1.454, peakM2: 2.8, wide: false },
    { id: 'F146', minUm: 0.927, maxUm: 2.0, peakM2: 2.95, wide: true },
    { id: 'F158', minUm: 1.38, maxUm: 1.774, peakM2: 2.9, wide: false },
    { id: 'F184', minUm: 1.683, maxUm: 2.0, peakM2: 2.8, wide: false },
    { id: 'F213', minUm: 1.95, maxUm: 2.3, peakM2: 2.8, wide: false },
];
