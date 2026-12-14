import { CHROMA_STEP } from '../../packages/explorer/src/processingRecipes/steps/colour/chromaStep.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { SeamField } from './@types/SeamField';
import type { SeamMode } from './@types/SeamMode';
import type { SeamZoom } from './@types/SeamZoom';

export const USAGE =
    'usage: npm run seam-check -- --url http://[::1]:<port> [--shots <dir>]   (a running explorer dev server)';

/** The blocks the check runs, each in its own page. NGC 2862's (program 1020) has flat sky; its y39 row is visit 3
 * and its y40 row visit 4, so the horizontal boundaries cross a change of visit (and of sky). Carina's (program
 * 1059, the 2x2 core of D10's 4x4 tuning block) has nebula across its lines: the cavity's blue rim runs along
 * x55y30|x56y30, a gradient a seam metric must not count as a step. */
export const SEAM_FIELDS: SeamField[] = [
    {
        name: 'ngc2862',
        cells: ['142p27x58y39', '142p27x59y39', '142p27x58y40', '142p27x59y40'],
        view: 'ra=141.2258&dec=26.7148',
        filters: ['F106', 'F129', 'F158'],
        preset: 'spread-hues',
    },
    {
        name: 'carina',
        cells: ['160m57x55y30', '160m57x56y30', '160m57x55y31', '160m57x56y31'],
        view: 'ra=159.2263&dec=-58.5925',
        filters: ['F062', 'F087', 'F106', 'F129', 'F158', 'F184', 'F213'],
        preset: 'nasa-carina',
    },
];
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
/** The chroma mode's fade: the presets leave it at 0, but it reads each level's σ, so the mode keeps it on. */
export const SEAM_CHROMA_FADE = 3;
/** Each mode runs every zoom and the level switch: softness and the fade read σ, so each must hold at every line.
 * Local contrast at detail 1.2 amplifies any step already in its input (NGC 2862's visit line, spec Risks). Balance
 * maps every channel by its anchors' slope, which can exceed 1 and so amplify a step too. The chroma fade greys by
 * the weakest group's SNR, which follows each level's σ, so it must hold at a level switch too. The gradient
 * step's plane is linearised per chunk, so chunk and coadd edges must still meet. */
export const SEAM_MODES: SeamMode[] = [
    {
        name: 'fixed',
        soften: 'fixed',
        fade: null,
        contrast: null,
        balance: false,
        chroma: null,
        gradient: false,
    },
    {
        name: 'noise',
        soften: 'noise',
        fade: null,
        contrast: null,
        balance: false,
        chroma: null,
        gradient: false,
    },
    {
        name: 'fade',
        soften: 'noise',
        fade: 2,
        contrast: null,
        balance: false,
        chroma: null,
        gradient: false,
    },
    {
        name: 'contrast',
        soften: 'noise',
        fade: null,
        contrast: { radius: 20, compress: 0.5, knee: 0.25, detail: 1.2 },
        balance: false,
        chroma: null,
        gradient: false,
    },
    {
        name: 'balance',
        soften: 'noise',
        fade: null,
        contrast: null,
        balance: true,
        chroma: null,
        gradient: false,
    },
    {
        name: 'chroma',
        soften: 'noise',
        fade: null,
        contrast: null,
        balance: false,
        chroma: { radius: CHROMA_STEP.defaults.radius, fade: SEAM_CHROMA_FADE },
        gradient: false,
    },
    {
        name: 'gradient',
        soften: 'noise',
        fade: null,
        contrast: null,
        balance: false,
        chroma: null,
        gradient: true,
    },
];
/** The level-switch partner of the fine zoom: the same regions one level coarser. */
export const SWITCH_ZOOM: SeamZoom = { name: 'switch', fovDeg: 0.2, minLevel: 2, maxLevel: 2 };

/** Pass: the step across a line (rampStep; medians at a level switch) is at most this many noise sigmas, per
 * channel (owner requirement). */
export const SEAM_STEP_MAX_SIGMA = 1;
/** Each boundary and chunk border is measured in this many equal stretches, and every one must pass. */
export const SEAM_SEGMENTS = 4;
/** Strip depth on each side of a line, device px. The ramp's slope comes from these rows: at 4 its noise lifted
 * NGC 2862's coarse visit line to 0.99 sigma (0.80 at 6; no slope, 0.67), deeper reaches more of a nebula's curve. */
export const STRIP_PX = 6;
/** Samples this close (device px, along the line) to a line's end are skipped: a corner belongs to two lines. */
export const CORNER_SKIP_PX = 2;
/** A chunk border shorter than this on screen is not measured: too few pixels for a median. */
export const MIN_LINE_PX = 100;
/** MAD to sigma for Gaussian noise. */
export const MAD_SIGMA = 1.4826;
/** A strip row keeps the pixels within this many MAD-sigmas of its median: stars are left out of the ramp fit. */
export const CLIP_SIGMA = 3;
/** Level-switch regions: discs this wide on the sky, this far from each cell's centre toward the block's corner. */
export const REGION_RADIUS_DEG = 0.001;
export const REGION_TOWARD_CORNER = 0.5;
/** Outer edges: at least this share of the strip outside must be transparent and inside drawn. A projection
 * 1 px off the overlay's empties one of the STRIP_PX depths along the whole edge (<= 5/6); a coadd's own no-data
 * (a cut corner) costs only a few percent. */
export const GEOMETRY_MIN_SHARE = 0.9;

/** The display the check reads is the field's preset's, opaque. */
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
