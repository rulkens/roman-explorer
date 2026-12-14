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
 * whole frame's (texel t spans frame px from t · f) at any window: `phase` (origin mod f) is how far into its coarse
 * texel the window starts, so target texel t spans window px from t · f − phase, the target holds
 * ⌈(phase + size) / f⌉ texels and window px p reads coarse coordinate (p + phase) / f. Radius 0 is off.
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
    // Floored, so a negative origin (past the frame's edge) still lands on the frame's grid.
    const phase = origin.map((o) => o - Math.floor(o / factor) * factor) as Vec2;
    const size: Vec2 = [Math.ceil((phase[0] + w) / factor), Math.ceil((phase[1] + h) / factor)];
    return {
        uvScale: [1 / (factor * size[0]), 1 / (factor * size[1])],
        uvOffset: [phase[0] / (factor * size[0]), phase[1] / (factor * size[1])],
        sigmaPx: sigmaScreen / factor,
        size,
        factor,
        phase,
    };
}
