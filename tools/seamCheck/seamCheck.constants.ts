import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { SeamMode } from './@types/SeamMode';
import type { SeamZoom } from './@types/SeamZoom';

export const USAGE =
    'usage: npm run seam-check -- [--url http://[::1]:<port>] [--shots <dir>]   (a running explorer dev server)';

/** A 2x2 block beside NGC 2862 (program 1020) whose cells all carry the three mixed filters. The y39 row is
 * visit 3 and the y40 row visit 4, so the horizontal boundaries cross a change of visit (and of sky). */
export const SEAM_CELLS = ['142p27x58y39', '142p27x59y39', '142p27x58y40', '142p27x59y40'];
/** Where the page opens, near the block's corner, so its cells reach the skycell cache before the selection. */
export const BLOCK_VIEW = 'ra=141.2258&dec=26.7148';
export const SEAM_FILTERS: FilterId[] = ['F106', 'F129', 'F158'];
/** Whose manifests give the block's geometry: every filter's coadd of a cell shares its WCS. */
export const GEOMETRY_FILTER = 'F158';

/** CSS px at dpr 2: 2400 device px across, so fov 0.4 deg draws level 3, 0.2 deg level 2 and 0.1 deg level 1. */
export const SEAM_VIEWPORT = { width: 1200, height: 800 };
export const SEAM_DPR = 2;
/** The boundary zooms: one with the whole block on screen (level >= 3), one at level <= 1 around its corner. */
export const SEAM_ZOOMS: SeamZoom[] = [
    { name: 'coarse', fovDeg: 0.4, minLevel: 3, maxLevel: 5 },
    { name: 'fine', fovDeg: 0.1, minLevel: 0, maxLevel: 1 },
];
/** Each mode runs every zoom and the level switch: softness and the fade read σ, so each must hold at every line. */
export const SEAM_MODES: SeamMode[] = [
    { name: 'fixed', soften: 'fixed', fade: null },
    { name: 'noise', soften: 'noise', fade: null },
    { name: 'fade', soften: 'noise', fade: 2 },
];
/** The level-switch partner of the fine zoom: the same regions one level coarser. */
export const SWITCH_ZOOM: SeamZoom = { name: 'switch', fovDeg: 0.2, minLevel: 2, maxLevel: 2 };

/** Pass: the step between two strips' medians is at most this many noise sigmas, per channel (owner requirement). */
export const SEAM_STEP_MAX_SIGMA = 1;
/** Each boundary and chunk border is measured in this many equal stretches, and every one must pass. */
export const SEAM_SEGMENTS = 4;
/** Strip depth on each side of a line, device px. */
export const STRIP_PX = 4;
/** Samples this close (device px, along the line) to a line's end are skipped: a corner belongs to two lines. */
export const CORNER_SKIP_PX = 2;
/** A chunk border shorter than this on screen is not measured: too few pixels for a median. */
export const MIN_LINE_PX = 100;
/** MAD to sigma for Gaussian noise. */
export const MAD_SIGMA = 1.4826;
/** Level-switch regions: discs this wide on the sky, this far from each cell's centre toward the block's corner. */
export const REGION_RADIUS_DEG = 0.001;
export const REGION_TOWARD_CORNER = 0.5;
/** Outer edges: at least this share of the strip outside must be transparent and inside drawn. A projection
 * 1 px off the overlay's empties one of the 4 depths along the whole edge (<= 75%); a coadd's own no-data
 * (a cut corner) costs only a few percent. */
export const GEOMETRY_MIN_SHARE = 0.9;

/** The display the check reads is the default preset's, opaque. */
export const SEAM_OPACITY = 1;

/** How long the block's skycells may take to reach the cache after the app settles. */
export const CACHE_TIMEOUT_MS = 30_000;
export const CACHE_POLL_MS = 250;
/** Cold builds take ~16 s each, three at once; then the fine level's chunks. */
export const DRAWN_TIMEOUT_MS = 600_000;
export const DRAWN_POLL_MS = 2000;
/** Frames to wait after a display or view change, so the overlay has drawn it before the readback. */
export const SETTLE_FRAMES = 4;
/** The 1:1 boundary crop `--shots` writes, CSS px around the first boundary's on-screen midpoint. */
export const CROP_SIZE: Vec2 = [240, 160];
/** The overlay's canvas (OVERLAY_CANVAS_STYLE): the only one on the page that lets the pointer through. */
export const OVERLAY_SELECTOR = 'canvas[style*="pointer-events: none"]';
/** Chunk requests in resource timing: `/levels/<program>/<fileSetName>/<level>/<cx>_<cy>`, the tail a chunkId. */
export const CHUNK_URL = /\/levels\/\d+\/(\w+\/\d+\/\d+_\d+)$/;
/** The page side, served by the app's Vite through `/@fs/` so it shares the app's modules. A URL path, so
 * no node:url: the page modules import this file too. */
export const PAGE_MODULE = `/@fs${new URL('./page/seamPage.ts', import.meta.url).pathname}`;
/** Resource-timing entries kept: every chunk request must stay listed, it is how the check knows what is drawn. */
export const RESOURCE_BUFFER = 1_000_000;
