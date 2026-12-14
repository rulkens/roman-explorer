import type { RootState } from '../../../@types/store/RootState';

/** WebGPU is missing for the session: no colour previews at all. */
export function selectGpuMissing({ mosaic }: RootState): boolean {
    return mosaic.gpu === 'unsupported';
}
