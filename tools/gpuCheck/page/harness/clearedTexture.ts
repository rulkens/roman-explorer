import { CHECK_TARGET_PX } from '../../gpuCheck.constants';

/** Runs in the page: a CHECK_TARGET_PX square texture a clear writes, so every texel a check reads holds `value`; the
 * format converts it, so no half-float packing here. */
export function clearedTexture(
    encoder: GPUCommandEncoder,
    device: GPUDevice,
    format: GPUTextureFormat,
    value: GPUColorDict,
    label: string,
): GPUTexture {
    const texture = device.createTexture({
        label,
        size: [CHECK_TARGET_PX, CHECK_TARGET_PX],
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
    encoder
        .beginRenderPass({
            colorAttachments: [
                {
                    view: texture.createView(),
                    loadOp: 'clear',
                    storeOp: 'store',
                    clearValue: value,
                },
            ],
        })
        .end();
    return texture;
}
