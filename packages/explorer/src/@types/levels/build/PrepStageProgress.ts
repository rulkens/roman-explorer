import type { ProgressStatus } from '@roman-explorer/shared/@types/progress/ProgressStatus';
import type { BuildStage } from '@roman-explorer/data/@types/levels/build/BuildStage';

/**
 * The selected area's progress through one Prepare step, summed over its watched coadds.
 * `fraction` (0–1) is the mean over the coadds; `coaddsPast` counts those wholly past the step.
 * `status` is `done` only once every coadd is past it, `failed` if any coadd stopped in it.
 * `read`/`total` are science-block bytes summed over the coadds; `sizesKnown` is false while a coadd not
 * yet done has no `total` (a cached coadd stays at 0). `coaddsFailed` counts the coadds that stopped here (one that failed before any stage counts as `source`);
 * `reason` is the first one's.
 */
export type PrepStageProgress = {
    stage: BuildStage;
    fraction: number;
    status: ProgressStatus;
    coaddsPast: number;
    coaddsTotal: number;
    read: number;
    total: number;
    sizesKnown: boolean;
    coaddsFailed: number;
    reason: string | null;
};
