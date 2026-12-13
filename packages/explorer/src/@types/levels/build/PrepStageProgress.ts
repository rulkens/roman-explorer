import type { BuildStage } from '@roman-explorer/data/@types/levels/build/BuildStage';

/**
 * The selected area's progress through one Prepare step, summed over its watched coadds.
 * `fraction` (0–1) is the mean over the coadds; `coaddsPast` counts those wholly past the step.
 * `status` is `done` only once every coadd is past it, `failed` if any coadd stopped in it.
 * `read`/`total` are science-block bytes summed over the coadds; `sizesKnown` is false while a coadd not
 * yet done has no `total` (a cached coadd stays at 0). `reason` is the first failure's here.
 */
export type PrepStageProgress = {
    stage: BuildStage;
    fraction: number;
    status: 'pending' | 'running' | 'done' | 'failed';
    coaddsPast: number;
    coaddsTotal: number;
    read: number;
    total: number;
    sizesKnown: boolean;
    reason: string | null;
};
