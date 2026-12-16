import type { FullscreenPass } from '../../@types/FullscreenPass';

/** `pipeline` drawn into `target`, its bind group 0 (`label`) holding `resources` at bindings 0, 1, … in order. */
export function fullscreenPass(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    resources: GPUBindingResource[],
    target: GPUTexture,
    label: string,
): FullscreenPass {
    return {
        pipeline,
        group: device.createBindGroup({
            label,
            layout: pipeline.getBindGroupLayout(0),
            entries: resources.map((resource, binding) => ({ binding, resource })),
        }),
        target,
    };
}
