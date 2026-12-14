import type { BuildStage } from '../levels/build/BuildStage';

/**
 * Where one coadd's build tells the board how far it has got; the dev server passes one per coadd.
 * `stage` marks the start of each stage, in `BUILD_STAGES` order.
 * `read` is the science block's bytes held so far and its size, during `source`.
 */
export type BuildReporter = {
    stage(stage: BuildStage): void;
    read(read: number, total: number): void;
};
