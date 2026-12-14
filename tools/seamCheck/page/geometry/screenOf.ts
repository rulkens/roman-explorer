import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Mat3 } from '@roman-explorer/shared/@types/math/Mat3';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { OverlayView } from '../../../../packages/explorer/src/@types/overlay/OverlayView';

/**
 * [ra, dec] to canvas device px (x right, y down): lib/projection.wesl's skyToClip in f64 on the CPU, `m` the
 * view's `viewBasis`. The projection check pins that WGSL to Aladin's world2pix within 0.001 px.
 */
export function screenOf(m: Mat3, view: OverlayView, sky: Vec2): Vec2 {
    const [x, y, z] = toUnitVector(...sky);
    const n = [0, 1, 2].map((r) => m[r] * x + m[r + 3] * y + m[r + 6] * z);
    const cphi = Math.hypot(n[0], n[1]);
    const ch = Math.sqrt(0.5 * (1 + n[0] / cphi));
    const sh = n[1] / (cphi * 2 * ch);
    const d = Math.sqrt(1 + cphi * ch);
    const quarter = 0.25 * view.fovDeg * DEG;
    const ref = (2 * Math.sin(quarter)) / Math.sqrt(1 + Math.cos(quarter));
    const [width, height] = view.size;
    const clipX = -(2 * cphi * sh) / d / ref;
    const clipY = (n[2] / d / ref) * (width / height);
    return [((clipX + 1) / 2) * width * view.dpr, ((1 - clipY) / 2) * height * view.dpr];
}
