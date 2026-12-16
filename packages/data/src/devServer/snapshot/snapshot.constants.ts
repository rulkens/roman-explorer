/** Shared with the explorer's writeSnapshot, which PUTs here. */
export const SNAPSHOT_ROUTE = '/snapshot';
/** Relative to the main checkout, where Claude reads it; the only file the route writes. */
export const SNAPSHOT_FILE = '.claude/desk/snapshot.json';
export const SNAPSHOT_TEMP_SUFFIX = '.tmp';
/** A snapshot is tens of KB; the cap only stops a runaway body filling memory. */
export const SNAPSHOT_MAX_BODY_BYTES = 5_000_000;
/** The parts every snapshot has (the explorer's Snapshot type); the body's `when` is checked as an ISO string too. */
export const SNAPSHOT_PARTS = ['camera', 'selection', 'recipe', 'view', 'export', 'mosaic'];
export const GIT_BRANCH_ARGS = ['rev-parse', '--abbrev-ref', 'HEAD'];
export const GIT_HEAD_ARGS = ['rev-parse', '--short', 'HEAD'];
