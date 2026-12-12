import type { RootState } from '../../@types/store/RootState';
import type { SearchState } from '../../@types/store/SearchState';

export function selectSearchStatus({ search }: RootState): SearchState['status'] {
    return search.status;
}
