import type { BuildStage } from '../levels/build/BuildStage';

/**
 * Where one coadd's build tells the board how far it has got; the dev server passes one per coadd.
 * `stage` marks the start of each stage, in `BUILD_STAGES` order.
 * `read` is the blocks' bytes held so far and their size, during `source`.
 * `step` is how many of the stage's visits are done, of `total`, during `verify` and `stack`.
 */
export type BuildReporter = {
    stage(stage: BuildStage): void;
    read(read: number, total: number): void;
    step(done: number, total: number): void;
};
