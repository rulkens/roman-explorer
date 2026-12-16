import { DEG } from '@roman-explorer/data/skycells.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { polygonCircle } from '../../selection/polygonCircle';
import { skyToFramePx } from '../../sky/skyToFramePx';
import { viewBasis } from '../../sky/viewBasis';

/**
 * The whole export picture: the AIT at the outline's centre, north up, dpr 1, its centre pixel `pixelDeg × 2^level`,
 * sized to the outline's bounding box and kept centred on it. `pixelDeg` is the coadds' L0 pixel.
 */
export function exportFrame(outline: Vec2[], pixelDeg: number, level: number): OverlayView {
    const circle = polygonCircle(outline);
    if (!circle) throw new Error('exportFrame: the outline has no mean direction');
    const pixelRad = pixelDeg * 2 ** level * DEG;
    // The AIT's centre pixel is 8 sin(fov / 8) / width rad (lib/projection.wesl's aitoffRef), so a frame `width` px
    // wide has fov 8 asin(width × pixel / 8). That keeps px offsets from the centre independent of the width: a 1 px
    // frame measures them.
    const fovFor = (width: number) => (8 * Math.asin((width * pixelRad) / 8)) / DEG;
    const unit: OverlayView = {
        centre: circle.centre,
        fovDeg: fovFor(1),
        rotationDeg: 0,
        size: [1, 1],
        dpr: 1,
    };
    const m = viewBasis(unit.centre, unit.rotationDeg);
    const reach = outline.reduce<Vec2>(
        (far, vertex) => {
            const [x, y] = skyToFramePx(m, unit, vertex);
            return [Math.max(far[0], Math.abs(x - 0.5)), Math.max(far[1], Math.abs(y - 0.5))];
        },
        [0, 0],
    );
    const size: Vec2 = [Math.ceil(2 * reach[0]), Math.ceil(2 * reach[1])];
    return { ...unit, fovDeg: fovFor(size[0]), size };
}
