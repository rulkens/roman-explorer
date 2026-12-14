import type { RootState } from '../../../@types/store/RootState';
import { selectAreaMix } from './selectAreaMix';

export function selectAreaMixEmpty(state: RootState): boolean {
    return selectAreaMix(state).length === 0;
}
