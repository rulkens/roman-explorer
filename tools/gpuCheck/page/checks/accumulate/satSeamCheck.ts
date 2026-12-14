/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the saturation feather across a chunk seam. sampleFinite
 * runs in a compute pass on two neighbouring chunks at the sky point they share; both must give the same sat, so a
 * core's feathered edge never steps at a seam.
 */
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { MASK_SATURATED } from '@roman-explorer/data/utils/source/source.constants';
import { createShaderModuleWithDevLog } from '@roman-explorer/shared/services/gpu/shaderCompileLogger';
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import { ACCUMULATE_WGSL } from '../../../../../packages/explorer/src/services/mosaicOverlay/shaders/overlayShaders.constants';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import { gpuBuffer } from '../../harness/gpuBuffer';
import probe from '../../../../../packages/explorer/src/services/mosaicOverlay/shaders/probes/satSeamProbe.wesl?raw';
import {
    SEAM_CHUNK_SIZE,
    SEAM_EXPECTED,
    SEAM_HEIGHTS,
    SEAM_MASK_A,
    SEAM_MASK_B,
    SEAM_TOLERANCE,
} from './saturationCheck.constants';

export async function satSeamCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const [width, height] = SEAM_CHUNK_SIZE;
    const texture = (format: GPUTextureFormat, data: Uint16Array | Uint8Array) => {
        const t = device.createTexture({
            label: 'gpucheck-seam-chunk',
            size: [width, height],
            format,
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        });
        device.queue.writeTexture(
            { texture: t },
            data as ArrayBufferView<ArrayBuffer>,
            { bytesPerRow: width * data.BYTES_PER_ELEMENT },
            [width, height],
        );
        return t.createView();
    };
    const values = new Uint16Array(new Float16Array(width * height).fill(1).buffer);
    const mask = (saturated: Vec2[]) => {
        const bytes = new Uint8Array(width * height);
        for (const [x, y] of saturated) bytes[y * width + x] = MASK_SATURATED;
        return bytes;
    };
    const sats = device.createBuffer({
        label: 'gpucheck-seam-sats',
        size: 16,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
    });
    const pipeline = device.createComputePipeline({
        label: 'gpucheck-sat-seam-pipeline',
        layout: 'auto',
        compute: {
            module: createShaderModuleWithDevLog(
                device,
                [ACCUMULATE_WGSL, probe].join('\n'),
                'gpucheck-sat-seam-probe',
            ),
            entryPoint: 'probe',
        },
    });
    const resources: GPUBindingResource[] = [
        texture('r16float', values),
        texture('r8uint', mask(SEAM_MASK_A)),
        texture('r16float', values),
        texture('r8uint', mask(SEAM_MASK_B)),
        { buffer: sats },
        {
            buffer: gpuBuffer(
                device,
                new Float32Array([...SEAM_HEIGHTS, 0, 0]),
                GPUBufferUsage.UNIFORM,
                'gpucheck-seam-heights',
            ),
        },
    ];
    const group = device.createBindGroup({
        label: 'gpucheck-sat-seam-group',
        layout: pipeline.getBindGroupLayout(0),
        entries: resources.map((resource, k) => ({ binding: 10 + k, resource })),
    });
    const readback = device.createBuffer({
        label: 'gpucheck-seam-readback',
        size: 16,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group);
    pass.dispatchWorkgroups(1);
    pass.end();
    encoder.copyBufferToBuffer(sats, 0, readback, 0, 16);
    device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const [a0, b0, a1, b1] = Array.from(new Float32Array(readback.getMappedRange().slice(0)));
    readback.unmap();
    const error = await device.popErrorScope();
    const worst = Math.max(
        ...[a0, b0].map((s) => Math.abs(s - SEAM_EXPECTED[0])),
        ...[a1, b1].map((s) => Math.abs(s - SEAM_EXPECTED[1])),
    );
    return [
        {
            name: 'sat-chunk-seam',
            pass: !error && worst <= SEAM_TOLERANCE,
            detail: error
                ? error.message
                : `sat A|B ${a0.toFixed(5)}|${b0.toFixed(5)} at the gutter tap, ${a1.toFixed(5)}|${b1.toFixed(5)} past it; expected ${SEAM_EXPECTED.join(' and ')} on both sides ±${SEAM_TOLERANCE}`,
        },
    ];
}
