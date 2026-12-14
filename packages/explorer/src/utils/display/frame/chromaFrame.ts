import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { ChromaFrame } from '../../../@types/overlay/frame/ChromaFrame';
import type { PixelWindow } from '../../../@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { devicePx } from './devicePx';
import { ARCSEC_PER_DEG, CHROMA_FRAME_OFF, CHROMA_SIGMA_MAX_PX } from './frame.constants';

/**
 * A chroma blur's frame for `view`: σ_s, the radius in device px at the centre (measured in lib/projection.wesl's AIT
 * plane, as contrastFrame does); factor f = max(2, ⌈σ_s / CHROMA_SIGMA_MAX_PX⌉); σ = σ_s / f. The coarse grid is the
 * whole frame's (texel t spans frame px from t · f) and the target holds `window`'s ⌈size / f⌉ texels from
 * origin / f. The chroma box passes fill target texel t from window px t · f, so the window's origin must sit on that
 * grid (renderWindow snaps it); it throws otherwise. Radius 0 is off.
 */
export function chromaFrame(
    view: OverlayView,
    { origin, size: [w, h] }: PixelWindow,
    radiusArcsec: number,
): ChromaFrame {
    const [width] = devicePx(view);
    const halfWidth = 2 * Math.SQRT2 * Math.sin((view.fovDeg * DEG) / 8);
    const sigmaPlane = (radiusArcsec / ARCSEC_PER_DEG) * DEG * Math.SQRT1_2;
    const sigmaScreen = (sigmaPlane * width) / (2 * halfWidth);
    if (!(sigmaScreen > 0)) return CHROMA_FRAME_OFF;
    const factor = Math.max(2, Math.ceil(sigmaScreen / CHROMA_SIGMA_MAX_PX));
    if (origin.some((o) => o % factor !== 0))
        throw new Error(`chromaFrame: window origin ${origin} is off the ${factor} px coarse grid`);
    const size: Vec2 = [Math.ceil(w / factor), Math.ceil(h / factor)];
    return {
        uvScale: [1 / (factor * size[0]), 1 / (factor * size[1])],
        uvOffset: [0, 0],
        sigmaPx: sigmaScreen / factor,
        size,
        factor,
    };
}
