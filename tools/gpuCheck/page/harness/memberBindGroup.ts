import { chunkId } from '../../../../packages/explorer/src/utils/levels/chunkId';
import type { createTextures } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/textures';
import { previewId } from '../../../../packages/explorer/src/services/mosaicOverlay/utils/previewId';
import type { AccumulateMember } from '../../@types/AccumulateMember';
import { CHECK_PREVIEW_SKY } from '../../gpuCheck.constants';

/**
 * Runs in the page: member k's draw group over `records`, its 2x2 texture uploaded through the overlay's own textures,
 * f16 bits as a level chunk (r16float) and numbers as a preview (r32float). The draw, not the upload, decides how the
 * shader levels the values.
 */
export function memberBindGroup(
    textures: ReturnType<typeof createTextures>,
    { values, draw }: AccumulateMember,
    k: number,
    layout: GPUBindGroupLayout,
    records: GPUBuffer,
): GPUBindGroup {
    const size = { width: 2, height: 2 };
    if (values instanceof Uint16Array) {
        const key = { fileSetName: draw.fileSetName, level: draw.level, cx: k, cy: 0 };
        textures.uploadLevel({ key, ...size, gutter: 0, bits: values });
        return textures.bindGroup(chunkId(key), layout, records);
    }
    const grey = { ...size, data: new Float32Array(values), sky: CHECK_PREVIEW_SKY };
    textures.uploadPreview(String(k), draw.filter, grey);
    return textures.bindGroup(previewId(String(k), draw.filter), layout, records);
}
