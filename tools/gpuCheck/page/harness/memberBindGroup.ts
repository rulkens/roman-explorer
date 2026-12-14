import { chunkId } from '../../../../packages/explorer/src/utils/levels/chunkId';
import type { createTextures } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import type { AccumulateMember } from '../../@types/AccumulateMember';
import { CHECK_FILE_SET_NAME } from '../../gpuCheck.constants';

/**
 * Runs in the page: member k's draw group over `records`, its square texture uploaded through the overlay's own
 * textures as a level chunk's f16 bits, rounded as `encodeF16Chunk` rounds a level.
 */
export function memberBindGroup(
    textures: ReturnType<typeof createTextures>,
    { values, draw }: AccumulateMember,
    k: number,
    layout: GPUBindGroupLayout,
    records: GPUBuffer,
): GPUBindGroup {
    const side = Math.sqrt(values.length);
    const key = { fileSetName: CHECK_FILE_SET_NAME, level: draw.level, cx: k, cy: 0 };
    const bits = new Uint16Array(new Float16Array(values).buffer);
    // No case flags a pixel yet: an all-zero mask, every pixel ordinary.
    const mask = new Uint8Array(values.length);
    textures.uploadLevel({ key, width: side, height: side, gutter: 0, bits, mask });
    return textures.bindGroup(chunkId(key), layout, records);
}
