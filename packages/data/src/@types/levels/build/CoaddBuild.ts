import type { BuildPhase } from './BuildPhase';
import type { BuildStage } from './BuildStage';

/**
 * Everything the dev server knows about one coadd's build, sent whole on the progress stream,
 * so a client replaces its copy rather than merging.
 * Lifecycle (`phase`) and position (`stage`) are separate: `failed` with `stage: 'verify'` failed in verify.
 * `read` and `total` are block bytes; `total` is 0 until the block index is parsed.
 * `stageDone` is the share (0–1) of the current stage done, for a stage that counts its visits (`verify`,
 * `stack`); 0 at each stage's start.
 */
export type CoaddBuild = {
    fileSetName: string;
    phase: BuildPhase;
    /** Running: the stage it is in; failed: the stage it stopped in; else null. */
    stage: BuildStage | null;
    read: number;
    total: number;
    stageDone: number;
    /** The failure, cache paths already masked with `CACHE_LABEL`; null unless failed. */
    reason: string | null;
};
