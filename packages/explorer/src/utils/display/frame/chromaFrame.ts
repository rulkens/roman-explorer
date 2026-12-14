import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { ChromaFrame } from '../../../@types/overlay/frame/ChromaFrame';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { devicePx } from './devicePx';
import { ARCSEC_PER_DEG, CHROMA_FRAME_OFF, CHROMA_SIGMA_MAX_PX } from './frame.constants';

/**
 * A chroma blur's frame for `view`: σ_s, the radius in device px at the centre (measured in lib/projection.wesl's AIT
 * plane, as contrastFrame does); factor f = max(2, ⌈σ_s / CHROMA_SIGMA_MAX_PX⌉); target ⌈screen / f⌉; σ = σ_s / f.
 * uvScale takes a screen pixel to the target's uv (texel t spans the screen from t · f); radius 0 is off.
 */
export function chromaFrame(view: OverlayView, radiusArcsec: number): ChromaFrame {
    const [width, height] = devicePx(view);
    const halfWidth = 2 * Math.SQRT2 * Math.sin((view.fovDeg * DEG) / 8);
    const sigmaPlane = (radiusArcsec / ARCSEC_PER_DEG) * DEG * Math.SQRT1_2;
    const sigmaScreen = (sigmaPlane * width) / (2 * halfWidth);
    if (!(sigmaScreen > 0)) return CHROMA_FRAME_OFF;
    const factor = Math.max(2, Math.ceil(sigmaScreen / CHROMA_SIGMA_MAX_PX));
    const size: Vec2 = [Math.ceil(width / factor), Math.ceil(height / factor)];
    return {
        uvScale: [1 / (factor * size[0]), 1 / (factor * size[1])],
        uvOffset: [0, 0],
        sigmaPx: sigmaScreen / factor,
        size,
        factor,
    };
}
