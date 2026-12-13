import type { RootState } from '../../../@types/store/RootState';
import { selectAreaSkycells } from './selectAreaSkycells';

export function selectAreaSkycellCount(state: RootState): number {
    return selectAreaSkycells(state).length;
}
