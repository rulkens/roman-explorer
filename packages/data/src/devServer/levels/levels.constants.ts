import type { BuildPhase } from '../../@types/levels/build/BuildPhase';
import type { BuildStage } from '../../@types/levels/build/BuildStage';
import type { CoaddBuild } from '../../@types/levels/build/CoaddBuild';

/** MAST's public S3 bucket; a coadd is `<base>/<program>/L3/<fileSetName>_coadd.asdf`. */
export const COADD_BASE_URL = 'https://stpubdata.s3.us-east-1.amazonaws.com/roman/public';
/** The `#ASDF BLOCK INDEX` sits in the file's last bytes; 16 KB covers it (measured on real coadds). */
export const TAIL_BYTES = 16384;
export const SOURCE_COMPRESSION = 'lz4';

export const MANIFEST_FILE = 'manifest.json';
/** Binary files are stored gzipped, and served as stored with `Content-Encoding: gzip`. */
export const EDGES_FILE = 'edges.f32.gz';
export const LEVEL_DIR_PREFIX = 'L';
export const CHUNK_EXTENSION = '.f16.gz';
/** A chunk's mask sits beside it: `L<k>/<cx>_<cy>.mask.gz`, RXM1. */
export const MASK_EXTENSION = '.mask.gz';
/** A write builds in `<fileSetName>.tmp<random>` and moves the folder it replaces to that name plus `.old`. */
export const TEMP_SUFFIX = '.tmp';
export const RETIRED_SUFFIX = '.old';

/** URL patterns of `/levels/:program/:fileSetName/...`; anything else answers 400 before any disk access. */
export const LEVELS_ROUTE_PREFIX = 'levels';
export const MANIFEST_SEGMENT = 'manifest.json';
/** `manifest.json?finest=<level>`: how deep a cold build goes; a chunk asked for finer builds the rest. */
export const FINEST_QUERY = 'finest';
/** `manifest.json?builtTo=<level>`: answer only once the set holds that level, building down to it; a stored
 * partial manifest does not answer for it. Without it any stored manifest answers. */
export const BUILT_TO_QUERY = 'builtTo';
export const EDGES_SEGMENT = 'edges';
export const PROGRAM_PATTERN = /^\d{1,6}$/;
/**
 * `\w` has no `.` or `/`, so a matching name can never climb out of the cache folder.
 * Group 1 is the program, zero-padded: the route's program segment must equal it.
 */
export const FILE_SET_PATTERN = /^r(\d{5})_[a-z]_v\d+_\w+_f\d{3}$/;
export const LEVEL_PATTERN = /^\d$/;
export const CHUNK_SEGMENT_PATTERN = /^(\d{1,3})_(\d{1,3})$/;
/** `<level>/<cx>_<cy>.mask` asks for that chunk's mask (MASK_EXTENSION on disk). */
export const MASK_SEGMENT_SUFFIX = '.mask';

/**
 * `GET /levels/progress?coadds=<fileSetName>,…` streams server-sent `build` events, each one
 * coadd's whole `CoaddBuild` as JSON: a snapshot per coadd on connect, then every change.
 */
export const PROGRESS_SEGMENT = 'progress';
export const PROGRESS_QUERY = 'coadds';
export const PROGRESS_SEPARATOR = ',';
export const PROGRESS_EVENT = 'build';
/** A guard on the query, and the client's cap on the builds one scene follows. */
export const MAX_PROGRESS_COADDS = 128;
/** Byte counts change per network chunk; a stage or phase change goes out at once. */
export const PROGRESS_THROTTLE_MS = 250;
/** A comment line now and then keeps proxies and the browser from dropping an idle stream. */
export const PROGRESS_KEEPALIVE_MS = 15_000;

/** A build's stages in run order; the explorer shows one Prepare row per stage, in this order. */
export const BUILD_STAGES: readonly BuildStage[] = [
    'source',
    'verify',
    'stack',
    'mask',
    'crop',
    'bin',
];
/** A build in one of these has a manifest to fetch, or a failure to report. */
export const SETTLED_BUILD_PHASES: readonly BuildPhase[] = ['done', 'failed'];
/** A coadd in one of these answers 202 for what the build has not written yet. */
export const BUILDING_PHASES: readonly BuildPhase[] = ['queued', 'running'];

/** A coadd the board has no entry for: not cached, not asked for. */
export const IDLE_BUILD: Omit<CoaddBuild, 'fileSetName'> = {
    phase: 'idle',
    stage: null,
    read: 0,
    total: 0,
    stageDone: 0,
    reason: null,
};

export const BUILD_LIMIT = 3;
/**
 * Visits all running builds may hold at once; a build costs one slot a visit (`createLimiter`). Pass 1 keeps
 * each visit's compressed science, weight and context, ~123 MB, so 24 visits hold ~3 GB; pass 2 adds ~0.65 GB
 * a build (two f32 accumulators, one visit decoded, featherWeights' distances and gap mask), ~2 GB for
 * BUILD_LIMIT builds: ~5 GB at peak, where three 15-visit Galactic Centre pairs would take ~7.5 GB.
 */
export const VISIT_BUDGET = 24;
/**
 * A queued build not asked for in this long is dropped before it starts: far over the explorer's poll gap
 * (RETRY_AFTER_S, never backed off), so a waiter still polling never loses its place.
 */
export const QUEUED_BUILD_STALE_MS = 40_000;
/**
 * One S3 stream runs ~5.2 MB/s (100 MB in 20 s); 16 ranges took 9.2 s. A big read is cut into up
 * to this many parts of at least `RANGE_PART_MIN_BYTES`.
 */
export const RANGE_PARTS = 16;
export const RANGE_PART_MIN_BYTES = 4 * 1024 * 1024;
/**
 * Caps sockets across all builds (3 builds x 16 parts = 48 otherwise). Chosen over a lower
 * BUILD_LIMIT because builds also decode, bin and gzip on the CPU, which a lower limit would
 * idle, while S3's per-connection speed is the bottleneck: 24 parts keep it busy.
 */
export const MAX_CONCURRENT_PARTS = 24;
/** A hung S3 read would hold a build slot forever; 2 min still fits the ~100 MB science block on a slow link. */
export const RANGE_READ_TIMEOUT_MS = 120_000;
/**
 * A part that fails on a network error, timeout or 5xx is retried this many times (delay grows
 * per attempt): 3 of 56 builds once died on one undici "fetch failed", each costing a ~100 MB redo.
 */
export const RANGE_RETRIES = 2;
/** `Error.name` marking a fault no retry can fix (4xx, 200, length mismatch). */
export const RANGE_FAULT_NAME = 'RangeFault';
export const RANGE_RETRY_DELAY_MS = 500;
export const RETRY_AFTER_S = 2;
/** Stands in for the cache's absolute path in 500 bodies and logs. */
export const CACHE_LABEL = '<levels cache>';
export const BYTES_PER_GB = 1e9;
export const BYTES_PER_MB = 1e6;
/** Under the main checkout, gitignored; one cache for all worktrees. `npm run cache:clear` removes it. */
export const LEVELS_CACHE_DIR = '.data-cache/levels';
/**
 * The crawl's inventory, under the main checkout: on-demand builds plan their visits from it. Unlike
 * buildIndex.constants' INVENTORY (this package's copy), it resolves from the main checkout, because the
 * dev server may run in a worktree that lacks the gitignored inventory.
 */
export const INVENTORY_FILE = 'packages/data/mast/inventory.jsonl';
/** Its parent is the main checkout, from any worktree. */
export const GIT_COMMON_DIR_ARGS = ['rev-parse', '--path-format=absolute', '--git-common-dir'];
