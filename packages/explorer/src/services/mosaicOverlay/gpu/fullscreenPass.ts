import type { FullscreenPass } from '../@types/FullscreenPass';

/** `pipeline` drawn into `target`, its bind group 0 holding `resources` at bindings 0, 1, … in order. */
export function fullscreenPass(
    device: GPUDevice,
    pipeline: GPURenderPipeline,
    resources: GPUBindingResource[],
    target: GPUTexture,
): FullscreenPass {
    return {
        pipeline,
        group: device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: resources.map((resource, binding) => ({ binding, resource })),
        }),
        target,
    };
}
