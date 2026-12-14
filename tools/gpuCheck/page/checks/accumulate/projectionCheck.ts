/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the real skycells' corners around PROJECTION_TARGET,
 * packed as the overlay packs a chunk mesh (`meshFromSkyVectors`), projected on the GPU by projection.wgsl from the view `makeOverlayHost` reads,
 * against Aladin's own `world2pix`, per fov and rotation. It builds an Aladin of the app's projection over the
 * app, because the sky adapter hands out no `world2pix`; the host, basis, packing and WGSL are the overlay's own.
 */
import A from 'aladin-lite';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { DEG } from '@roman-explorer/data/skycells.constants';
import { fetchSkycells } from '../../../../../packages/explorer/src/api/fetchSkycells';
import { createShaderModuleWithDevLog } from '@roman-explorer/shared/services/gpu/shaderCompileLogger';
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import projection from '../../../../../packages/explorer/src/services/mosaicOverlay/shaders/lib/projection.wesl?raw';
import { packView } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/packView';
import { meshFromSkyVectors } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/meshFromSkyVectors';
import { viewAnchor } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/viewAnchor';
import { viewBasis } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/viewBasis';
import { makeOverlayHost } from '../../../../../packages/explorer/src/services/skyAdapter/aladin/overlayHost';
import { SKY_PROJECTION } from '../../../../../packages/explorer/src/services/skyAdapter/createSkyAdapter.constants';
import { viewCover } from '../../../../../packages/explorer/src/utils/sky/viewCover';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import {
    CORNER_FLOATS,
    PROBE_WORKGROUP,
    PROJECTION_CENTRE_SHIFT,
    PROJECTION_FETCH_RADIUS_DEG,
    PROJECTION_FOVS_DEG,
    PROJECTION_ROTATIONS_DEG,
    PROJECTION_SKY_STYLE,
    PROJECTION_TARGET,
    PROJECTION_TOLERANCE_PX,
} from '../../../gpuCheck.constants';
import { gpuBuffer } from '../../harness/gpuBuffer';
import probe from '../../../../../packages/explorer/src/services/mosaicOverlay/shaders/probes/projectionProbe.wesl?raw';

/** skyToClip of each corner record (anchor, offset) under `view`; returns clip xy pairs. */
async function projectOnGpu(
    device: GPUDevice,
    pipeline: GPUComputePipeline,
    view: Float32Array<ArrayBuffer>,
    corners: Float32Array<ArrayBuffer>,
): Promise<Float32Array> {
    const count = corners.length / CORNER_FLOATS;
    const size = count * 8;
    const out = device.createBuffer({
        label: 'gpucheck-projection-clip',
        size,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
    });
    const readback = device.createBuffer({
        label: 'gpucheck-projection-readback',
        size,
        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    });
    const group = device.createBindGroup({
        label: 'gpucheck-projection-group',
        layout: pipeline.getBindGroupLayout(0),
        entries: [
            {
                binding: 0,
                resource: {
                    buffer: gpuBuffer(device, view, GPUBufferUsage.UNIFORM, 'gpucheck-view-row'),
                },
            },
            {
                binding: 1,
                resource: {
                    buffer: gpuBuffer(
                        device,
                        corners,
                        GPUBufferUsage.STORAGE,
                        'gpucheck-projection-corners',
                    ),
                },
            },
            { binding: 2, resource: { buffer: out } },
        ],
    });
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group);
    pass.dispatchWorkgroups(Math.ceil(count / PROBE_WORKGROUP));
    pass.end();
    encoder.copyBufferToBuffer(out, 0, readback, 0, size);
    device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const clip = new Float32Array(readback.getMappedRange().slice(0));
    readback.unmap();
    return clip;
}

export async function projectionCheck(): Promise<GpuCheckResult[]> {
    const answer = await fetchSkycells(
        viewCover(PROJECTION_TARGET, PROJECTION_FETCH_RADIUS_DEG),
        new AbortController().signal,
    );
    const cells = 'skycells' in answer ? answer.skycells : [];
    if (cells.length === 0)
        return [{ name: 'projection', pass: false, detail: 'no skycells near the target' }];
    // One quad per cell (grid 1): vertex k is corner k.
    const meshes = cells.map((c) =>
        meshFromSkyVectors(
            c.corners.map(([ra, dec]) => toUnitVector(ra, dec)),
            [],
            1,
        ),
    );
    const [ra, dec] = cells[0].corners[0];

    const sky = document.createElement('div');
    Object.assign(sky.style, PROJECTION_SKY_STYLE);
    document.body.append(sky);
    await A.init;
    const aladin = A.aladin(sky, { projection: SKY_PROJECTION, log: false });
    const host = makeOverlayHost(aladin);
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const code = [projection, `const PROBE_WORKGROUP = ${PROBE_WORKGROUP}u;`, probe].join('\n');
    const pipeline = device.createComputePipeline({
        label: 'gpucheck-projection-pipeline',
        layout: 'auto',
        compute: {
            module: createShaderModuleWithDevLog(device, code, 'gpucheck-projection-probe'),
            entryPoint: 'probe',
        },
    });

    const results: GpuCheckResult[] = [];
    for (const fov of PROJECTION_FOVS_DEG) {
        for (const rotation of PROJECTION_ROTATIONS_DEG) {
            const [east, north] = PROJECTION_CENTRE_SHIFT;
            aladin.gotoRaDec(ra + (east * fov) / Math.cos(dec * DEG), dec + north * fov);
            aladin.setFoV(fov);
            aladin.setRotation(rotation);
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

            const view = host.readView();
            const [width, height] = view.size;
            const m = viewBasis(view.centre, view.rotationDeg);
            // Only on-canvas corners count.
            const records: number[] = [];
            const expected: Vec2[] = [];
            cells.forEach((cell, c) =>
                cell.corners.forEach((corner, k) => {
                    const p = aladin.world2pix(...corner);
                    if (!p || p[0] < 0 || p[0] > width || p[1] < 0 || p[1] > height) return;
                    const offset = meshes[c].offsets.subarray(k * 3, k * 3 + 3);
                    records.push(...viewAnchor(m, meshes[c].anchor), 0, ...offset, 0);
                    expected.push(p);
                }),
            );
            const name = `projection-fov${fov}-rot${rotation}`;
            if (expected.length === 0) {
                results.push({ name, pass: false, detail: 'no skycell corner on the canvas' });
                continue;
            }
            const clip = await projectOnGpu(
                device,
                pipeline,
                packView(m, view),
                new Float32Array(records),
            );
            const worst = Math.max(
                ...expected.map(
                    ([x, y], i) =>
                        Math.hypot(
                            ((clip[2 * i] + 1) / 2) * width - x,
                            ((1 - clip[2 * i + 1]) / 2) * height - y,
                        ) * view.dpr,
                ),
            );
            results.push({
                name,
                pass: worst <= PROJECTION_TOLERANCE_PX,
                detail: `${expected.length} corners, max ${worst.toFixed(4)} device px from world2pix (limit ${PROJECTION_TOLERANCE_PX})`,
            });
        }
    }
    const error = await device.popErrorScope();
    return error ? [{ name: 'projection', pass: false, detail: error.message }] : results;
}
