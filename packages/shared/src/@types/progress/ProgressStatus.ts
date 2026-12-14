/**
 * Where a task stands: `pending` not started, `running` under way,
 * `done` finished, `failed` stopped by an error.
 */
export type ProgressStatus = 'pending' | 'running' | 'done' | 'failed';
