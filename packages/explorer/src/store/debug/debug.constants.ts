import type { DebugState } from '../../@types/store/slices/DebugState';

export const DEBUG_INITIAL_STATE: DebugState = { open: true, snapshot: { kind: 'idle' } };
/** Only the dev server serves `/snapshot`. */
export const SNAPSHOT_SUPPORTED: boolean = import.meta.env.DEV;
