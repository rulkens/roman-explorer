/** Why the three tools refuse to guess: the old default :5173 was answered by another checkout, whose app ran under this
 * checkout's check pages, and the title check cannot tell two copies of the same app apart. */
export const URL_REQUIRED =
    "--url is required: the dev server serving this checkout (several worktrees run their own; :5173 may be another's)";
export const DEFAULT_SIZE = '1728x1000';
export const DEFAULT_DPR = 2;
export const DEFAULT_TIMEOUT_S = 60;
export const JPEG_QUALITY = 90;
/** Default output folder, relative to where `npm run` starts the tool (the repo root); gitignored. */
export const SHOT_DIR = 'shots';
/** Aladin reports no "imagery loaded" event, so after the app settles the backdrop tiles get this long to land. */
export const TILE_GRACE_MS = 2000;
/** A renderer name matching this is a software rasteriser: the sky would be drawn on the CPU, slowly and differently. */
export const SOFTWARE_RENDERER = /swiftshader|llvmpipe|software/i;
/** Metal through ANGLE, so headless Chromium gets the real GPU as headed Chromium does. */
export const GPU_ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'];

export const USAGE =
    'usage: npm run shot -- --url URL [ra=141.18&dec=26.75&fov=0.5] [--out FILE] ' +
    '[--size WxH] [--dpr N] [--png] [--timeout SECONDS]';
/** The page title of the explorer: a shot of any other server on the port is refused. */
export const APP_TITLE = 'Roman Explorer';

export const VALUE_FLAGS = ['--url', '--out', '--size', '--dpr', '--timeout'];
