import type { RootState } from '../../@types/store/RootState';

export function selectDebugOpen({ debug }: RootState): boolean {
    return debug.open;
}
