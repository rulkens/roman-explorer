import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { SizedTargets } from '../@types/SizedTargets';
import {
    COMPOSITE_TARGET,
    DISPLAY_TARGET,
    GROUP_TARGET,
    LUMINANCE_TARGET,
    SOFTNESS_TARGET,
    WEAKEST_SNR_TARGET,
} from '../mosaicOverlay.constants';

/** One view's targets at `size` (device px) and the composite and resolve groups over them, the resolve's reading the
 * frame's one `anchors` target too; the frame renderer owns them. */
export function viewTargets(
    device: GPUDevice,
    composite: GPURenderPipeline,
    resolve: GPURenderPipeline,
    displayBuffer: GPUBuffer,
    anchors: GPUTexture,
    size: Vec2,
): SizedTargets {
    const [members, sums, softnesses, luminance, weakest, display] = (
        [
            [GROUP_TARGET, 'group-target'],
            [COMPOSITE_TARGET, 'composite-target'],
            [SOFTNESS_TARGET, 'softness-target'],
            [LUMINANCE_TARGET, 'luminance-target'],
            [WEAKEST_SNR_TARGET, 'weakest-snr-target'],
            [DISPLAY_TARGET, 'display-target'],
        ] as const
    ).map(([{ format }, label]) =>
        device.createTexture({
            label,
            size,
            format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        }),
    );
    const compositeGroup = device.createBindGroup({
        label: 'composite-frame-group',
        layout: composite.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: displayBuffer } },
            { binding: 1, resource: members.createView() },
        ],
    });
    const resolveGroup = device.createBindGroup({
        label: 'resolve-group',
        layout: resolve.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: displayBuffer } },
            { binding: 1, resource: sums.createView() },
            { binding: 2, resource: softnesses.createView() },
            { binding: 3, resource: luminance.createView() },
            { binding: 4, resource: anchors.createView() },
            { binding: 5, resource: weakest.createView() },
        ],
    });
    return {
        members,
        sums,
        softnesses,
        luminance,
        weakest,
        display,
        compositeGroup,
        resolveGroup,
    };
}
