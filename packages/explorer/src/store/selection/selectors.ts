import type { Selection } from '../../@types/selection/Selection';
import type { RootState } from '../../@types/store/RootState';

export function selectCurrentSelection({ selection }: RootState): Selection {
    return selection.current;
}

export function selectHasSelection({ selection }: RootState): boolean {
    return selection.current.kind !== 'none';
}
