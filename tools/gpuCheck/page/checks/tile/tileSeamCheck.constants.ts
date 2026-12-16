import type { MosaicDisplay } from '../../../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../../../packages/explorer/src/@types/overlay/OverlayView';
import { BALANCE_DISPLAY } from '../frame/balanceCheck.constants';

/** 640 × 384 device px at fov 0.4°: the 20″ fill is σ_s 8.9 px, factor 5; the 10″ colour noise σ_s 4.4 px, factor
 * 3. Coprime factors, so a window origin can sit off both coarse grids at once. */
export const TILE_SEAM_VIEW: OverlayView = {
    centre: [0, 0],
    fovDeg: 0.4,
    rotationDeg: 0,
    size: [640, 384],
    dpr: 1,
};
/** The members' quad spans a wider fov than the frame, so local contrast's padded base reads sky past every edge. */
export const TILE_SEAM_QUAD_FOV_DEG = 0.5;
/** Balance's three primary groups with local contrast, colour noise and balance on, at a non-zero exposure: an
 * export's tiles must match the screen's frame with the recipe's exposure too. */
export const TILE_SEAM_DISPLAY: MosaicDisplay = {
    ...BALANCE_DISPLAY,
    stretch: { ...BALANCE_DISPLAY.stretch, exposure: 0.5 },
    localContrast: { radius: 20, compress: 0.5, knee: 0.25, detail: 1.5 },
    chroma: { radius: 10, fade: 0 },
};
/** 3 × 2 tiles. With the margin (40 px) every inner render window's origin, 173 and 388 across, 151 down, sits off
 * both the fill's grid (5) and the colour noise's (3): the check asserts it. */
export const TILE_SEAM_CUTS: [number[], number[]] = [
    [0, 213, 428, 640],
    [0, 191, 384],
];
export const TILE_SEAM_CHUNK_PX = 128;
/** The blue member (group 0) holds no data from this texel column on, about frame x 400: the right of the frame is
 * covered by two groups of three, so the fill acts across the inner cut at x 428. */
export const TILE_SEAM_HOLE_COLUMN = 77;
/** Half-float rounding: the display targets are rgba16float. */
export const TILE_SEAM_TOLERANCE = 2 ** -10;
