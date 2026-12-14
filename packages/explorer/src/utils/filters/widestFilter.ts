import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ImagingFilter } from '../../@types/filters/ImagingFilter';
import { IMAGING_FILTERS } from './filters.constants';

/** The widest band (maxUm − minUm in IMAGING_FILTERS) among the filters `names` lists; null when it lists none. No two
 * imaging filters tie. A name that is no imaging filter ('mix') is skipped. */
export function widestFilter(names: string[]): FilterId | null {
    const width = ({ minUm, maxUm }: ImagingFilter) => maxUm - minUm;
    const widest = IMAGING_FILTERS.filter(({ id }) =>
        names.includes(id),
    ).reduce<ImagingFilter | null>((best, f) => (best && width(best) > width(f) ? best : f), null);
    return widest?.id ?? null;
}
