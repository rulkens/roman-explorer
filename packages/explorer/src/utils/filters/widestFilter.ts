import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ImagingFilter } from '../../@types/filters/ImagingFilter';
import { IMAGING_FILTERS } from './filters.constants';

/** The mixed filter with the widest band (maxUm − minUm in IMAGING_FILTERS); null for an empty mix. No two imaging
 * filters tie. A mix entry that names no imaging filter is skipped. */
export function widestFilter(mix: MixLayer[]): FilterId | null {
    const width = ({ minUm, maxUm }: ImagingFilter) => maxUm - minUm;
    const widest = IMAGING_FILTERS.filter(({ id }) =>
        mix.some((layer) => layer.filter === id),
    ).reduce<ImagingFilter | null>((best, f) => (best && width(best) > width(f) ? best : f), null);
    return widest?.id ?? null;
}
