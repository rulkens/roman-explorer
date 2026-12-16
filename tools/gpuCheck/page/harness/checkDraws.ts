import type { OverlayView } from '../../../../packages/explorer/src/@types/overlay/OverlayView';
import type { FrameDraws } from '../../../../packages/explorer/src/services/mosaicOverlay/@types/FrameDraws';
import type { createTextures } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import type { AccumulateMember } from '../../@types/AccumulateMember';
import { checkQuad } from './quad/checkQuad';
import { uploadMember } from './uploadMember';

/**
 * Runs in the page: gpu-check's members as a frame view's draws, source k being member k alone in colour group k,
 * each `checkQuad` over `view`. A record is the member's own draw: it ignores the view basis and the display.
 */
export function checkDraws(
    device: GPUDevice,
    textures: ReturnType<typeof createTextures>,
    view: OverlayView,
    groups: AccumulateMember[],
): FrameDraws<number> {
    const quad = checkQuad(device, view);
    const ids = groups.map((member, k) => uploadMember(textures, member, k));
    return {
        plan: () => groups.map((_, k) => [k]),
        record: (k) => groups[k].draw,
        mesh: () => quad,
        bindGroup: (k, layout, records) => textures.bindGroup(ids[k], layout, records),
    };
}
