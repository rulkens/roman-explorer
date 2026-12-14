import { chunkId } from '../../../../packages/explorer/src/utils/levels/chunkId';
import type { createTextures } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import { LAYER_RECORD_BYTES } from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import type { AccumulateMember } from '../../@types/AccumulateMember';

/**
 * Runs in the page: member k's draw group over `records`. F16 bits upload as a level chunk through the overlay's own
 * textures; numbers as an r32float bound as the overlay binds a chunk, so a hand value meets exact inputs (f16 would
 * round them past a check's tolerance).
 */
export function memberBindGroup(
    device: GPUDevice,
    textures: ReturnType<typeof createTextures>,
    { values, draw }: AccumulateMember,
    k: number,
    layout: GPUBindGroupLayout,
    records: GPUBuffer,
): GPUBindGroup {
    const side = Math.sqrt(values.length);
    if (values instanceof Uint16Array) {
        const key = { fileSetName: draw.fileSetName, level: draw.level, cx: k, cy: 0 };
        textures.uploadLevel({ key, width: side, height: side, gutter: 0, bits: values });
        return textures.bindGroup(chunkId(key), layout, records);
    }
    const texture = device.createTexture({
        size: [side, side],
        format: 'r32float',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture(
        { texture },
        new Float32Array(values),
        { bytesPerRow: side * Float32Array.BYTES_PER_ELEMENT },
        [side, side],
    );
    return device.createBindGroup({
        layout,
        entries: [
            { binding: 0, resource: { buffer: records, size: LAYER_RECORD_BYTES } },
            { binding: 1, resource: texture.createView() },
        ],
    });
}
