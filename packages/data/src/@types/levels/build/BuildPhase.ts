/**
 * Where a coadd's float-pyramid build is in its life on the dev server.
 * `idle`: not cached and not asked for yet; `queued`: asked for, waiting for a build slot;
 * `running`: holding a slot; `done`: its manifest is on disk; `failed`: the last build threw.
 */
export type BuildPhase = 'idle' | 'queued' | 'running' | 'done' | 'failed';
