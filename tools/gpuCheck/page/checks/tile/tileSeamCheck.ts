/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the spec's renderer guarantee. One frame with local
 * contrast, colour noise, the coverage fill and balance on, through the overlay's own frame renderer onto rgba32float,
 * rendered whole and as 3 × 2 tiles, each over its renderWindow and cropped (`tile-seams`). `tile-seams-control`
 * renders the same tiles with no margin and must differ near an inner edge, or the check could not fail. Every inner
 * window must start off both chroma grids, so chroma's phase is exercised, not only phase 0.
 */
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { PixelWindow } from '../../../../../packages/explorer/src/@types/overlay/frame/PixelWindow';
import { requestGpuDevice } from '../../../../../packages/explorer/src/services/gpu/requestGpuDevice';
import { createFrameRenderer } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/frameRenderer';
import { TILE_READER_TEXEL_BYTES } from '../../../../../packages/explorer/src/services/tileReader/tileReader.constants';
import { paddedRowBytes } from '../../../../../packages/explorer/src/services/tileReader/utils/paddedRowBytes';
import { createTextures } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import { chromaFrame } from '../../../../../packages/explorer/src/utils/display/frame/chromaFrame';
import { COVERAGE_FILL_ARCSEC } from '../../../../../packages/explorer/src/utils/display/frame/frame.constants';
import { fullWindow } from '../../../../../packages/explorer/src/utils/display/frame/fullWindow';
import { renderWindow } from '../../../../../packages/explorer/src/utils/display/frame/renderWindow';
import { windowMargin } from '../../../../../packages/explorer/src/utils/display/frame/windowMargin';
import { CLIP_INSPECT_OFF } from '../../../../../packages/explorer/src/utils/mosaic/histogram/histogram.constants';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { CHECK_DRAW, CHECK_OPACITY, CHECK_OUTPUT_FORMAT } from '../../../gpuCheck.constants';
import { checkDraws } from '../../harness/checkDraws';
import { readTexture } from '../../harness/readTexture';
import {
    TILE_SEAM_CHUNK_PX as N,
    TILE_SEAM_CUTS,
    TILE_SEAM_DISPLAY as display,
    TILE_SEAM_HOLE_COLUMN,
    TILE_SEAM_QUAD_FOV_DEG,
    TILE_SEAM_TOLERANCE,
    TILE_SEAM_VIEW as view,
} from './tileSeamCheck.constants';

export async function tileSeamCheck(): Promise<GpuCheckResult[]> {
    const device = await requestGpuDevice();
    device.pushErrorScope('validation');
    const [xs, ys] = TILE_SEAM_CUTS;
    const tiles: PixelWindow[] = ys.slice(1).flatMap((y1, j) =>
        xs.slice(1).map((x1, i) => ({
            origin: [xs[i], ys[j]] as Vec2,
            size: [x1 - xs[i], y1 - ys[j]] as Vec2,
        })),
    );
    // Sawtooth fields of distinct periods per member, so the blurs see varied colour at every scale; the blue
    // member (group 0) has a hole down the right of the frame.
    const saw = (p: number, k: number) =>
        ((p % N) * (3 + k) + Math.floor(p / N) * (5 + 2 * k)) % 23;
    const members = display.layers.map(({ filter, sky, spread }, k) => ({
        values: Array.from({ length: N * N }, (_, p) =>
            k === 0 && p % N >= TILE_SEAM_HOLE_COLUMN
                ? NaN
                : sky + spread * (0.1 + (0.8 * saw(p, k)) / 23),
        ),
        draw: { ...CHECK_DRAW, filter },
    }));
    const renderer = createFrameRenderer(device, CHECK_OUTPUT_FORMAT);
    const quadView = { ...view, fovDeg: TILE_SEAM_QUAD_FOV_DEG };
    const draws = checkDraws(device, createTextures(device), quadView, members);
    /** `window` rendered and read back: channel c of frame px (x, y). */
    const read = async (window: PixelWindow) => {
        const target = device.createTexture({
            label: 'gpucheck-tile-target',
            size: window.size,
            format: CHECK_OUTPUT_FORMAT,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        });
        const encoder = device.createCommandEncoder({ label: 'gpucheck-tile-frame' });
        const frame = { view, window, display, opacity: CHECK_OPACITY, inspect: CLIP_INSPECT_OFF };
        renderer.render(frame, draws, target, encoder);
        device.queue.submit([encoder.finish()]);
        const rowBytes = paddedRowBytes(window.size[0], TILE_READER_TEXEL_BYTES);
        const texels = new Float32Array(await readTexture(device, target, rowBytes));
        target.destroy();
        const [ox, oy] = window.origin;
        return (x: number, y: number, c: number) =>
            texels[((y - oy) * rowBytes) / 4 + (x - ox) * 4 + c];
    };
    const whole = await read(fullWindow(view));
    /** The largest |tile − whole| over every tile rendered over `windowOf` it, at the frame px `counts` keeps. */
    const worst = async (
        windowOf: (tile: PixelWindow) => PixelWindow,
        counts: (x: number, y: number) => boolean,
    ) => {
        let max = 0;
        for (const tile of tiles) {
            const at = await read(windowOf(tile));
            const [[x0, y0], [w, h]] = [tile.origin, tile.size];
            for (let y = y0; y < y0 + h; y++)
                for (let x = x0; x < x0 + w; x++)
                    if (counts(x, y))
                        for (let c = 0; c < 4; c++)
                            max = Math.max(max, Math.abs(at(x, y, c) - whole(x, y, c)));
        }
        return max;
    };
    const seams = await worst(
        (tile) => renderWindow(tile, view, display),
        () => true,
    );
    const margin = windowMargin(view, display);
    const near = (p: number, cuts: number[]) =>
        cuts.slice(1, -1).some((c) => Math.abs(p + 0.5 - c) < margin);
    const control = await worst(
        (tile) => tile,
        (x, y) => near(x, xs) || near(y, ys),
    );
    const error = await device.popErrorScope();

    // Each inner window edge (origin > 0) must sit off both the fill's and the colour noise's coarse grid.
    const phases = tiles
        .map((tile) => renderWindow(tile, view, display))
        .filter(({ origin }) => origin.some((o) => o > 0))
        .map((window) =>
            [COVERAGE_FILL_ARCSEC, display.chroma.radius].map((radius) => ({
                window,
                phase: chromaFrame(view, window, radius).phase,
            })),
        );
    const offGrid = phases
        .flat()
        .every(({ window, phase }) => phase.every((p, i) => window.origin[i] === 0 || p > 0));
    const listed = phases.map(([fill, noise]) => `(${fill.phase}|${noise.phase})`).join(' ');
    return [
        {
            name: 'tile-seams',
            pass: !error && offGrid && seams <= TILE_SEAM_TOLERANCE,
            detail: error
                ? error.message
                : `worst |tile - whole| ${seams.toExponential(3)} over 3 x 2 tiles (tolerance 2^-10); inner windows' phases (fill | colour noise) ${listed}${offGrid ? '' : ': an inner window sits on a coarse grid'}`,
        },
        {
            name: 'tile-seams-control',
            pass: !error && control > TILE_SEAM_TOLERANCE,
            detail: error
                ? error.message
                : `with no margin, worst |tile - whole| within ${margin} px of an inner edge ${control.toExponential(3)} (must exceed 2^-10)`,
        },
    ];
}
