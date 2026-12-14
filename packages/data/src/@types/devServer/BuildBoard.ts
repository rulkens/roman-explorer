import type { BuildStage } from '../levels/build/BuildStage';
import type { CoaddBuild } from '../levels/build/CoaddBuild';

/**
 * The dev server's one home of each coadd's build facts: callers signal, the board owns the transitions.
 * `queued` starts a fresh entry (read, total, stage and reason cleared) unless one is already queued
 * or running: every 202 poll asks again, and must not wipe the progress of the build it waits for.
 * `stage` starts its `stageDone` at 0. `failed` keeps the stage the build stopped in. Subscribers get the whole new entry after every change.
 * `building` is true while the coadd is queued or running. `dropped` puts a queued build the queue gave
 * up on back to idle; left `queued`, its missing pieces would answer 202 forever.
 */
export type BuildBoard = {
    get(fileSetName: string): CoaddBuild | undefined;
    building(fileSetName: string): boolean;
    queued(fileSetName: string): void;
    running(fileSetName: string): void;
    stage(fileSetName: string, stage: BuildStage): void;
    read(fileSetName: string, read: number, total: number): void;
    step(fileSetName: string, stageDone: number): void;
    done(fileSetName: string): void;
    failed(fileSetName: string, reason: string): void;
    dropped(fileSetName: string): void;
    subscribe(listener: (build: CoaddBuild) => void): () => void;
};
