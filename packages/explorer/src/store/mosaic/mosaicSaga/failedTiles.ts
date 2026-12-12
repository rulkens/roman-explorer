import type { Task } from 'redux-saga';

/** Tiles a finished run failed to build; a run still building, cancelled or never started has none. */
export function failedTiles(run: Task | null): number {
    return run && !run.isRunning() ? ((run.result() as number | undefined) ?? 0) : 0;
}
