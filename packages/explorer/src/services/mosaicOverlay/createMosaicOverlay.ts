import type { MosaicOverlay } from '../../@types/overlay/MosaicOverlay';
import type { OverlayHost } from '../../@types/overlay/OverlayHost';
import type { OverlayScene } from '../../@types/overlay/OverlayScene';
import { initGpu } from '../gpu/initGpu';
import type { OverlayState } from './@types/OverlayState';
import { startFrameLoop } from './gpu/frameLoop';
import { createSceneMeshes } from './gpu/sceneMeshes';
import { createTextures } from './gpu/textures';
import { OVERLAY_CANVAS_STYLE, OVERLAY_EMPTY_SCENE } from './mosaicOverlay.constants';
import { chunkId } from '../../utils/levels/chunkId';
import { previewId } from './utils/previewId';

/**
 * The WebGPU mosaic over the sky: a canvas through `host`, textures and meshes on the device, and a frame loop
 * that draws from the latest scene and display. Create it after `A.aladin()` (see `startFrameLoop`); it never
 * listens to Aladin's events. Rejects when WebGPU or an adapter is missing, before touching the host.
 */
export async function createMosaicOverlay(host: OverlayHost): Promise<MosaicOverlay> {
    const canvas = document.createElement('canvas');
    Object.assign(canvas.style, OVERLAY_CANVAS_STYLE);
    const gpu = await initGpu(canvas);
    host.insertCanvas(canvas);
    const { device } = gpu;
    const state: OverlayState = { scene: OVERLAY_EMPTY_SCENE, display: null, dirty: true };
    const textures = createTextures(device);
    const meshes = createSceneMeshes(device);
    const stop = startFrameLoop(gpu, host, state, textures, meshes);
    const changed = () => {
        state.dirty = true;
    };
    // `destroy` also resolves device.lost (reason 'destroyed'); only a real loss is reported.
    const lost = new Promise<void>((resolve) => {
        void device.lost.then(({ reason }) => {
            if (reason === 'destroyed') return;
            stop();
            resolve();
        });
    });

    function setScene(scene: OverlayScene): void {
        state.scene = scene;
        // Owners as the caches key them: a chunk by its fileSetName, a preview texture by cell|filter, a preview mesh by cell.
        const owners = new Set(
            scene.cells.flatMap(({ name, coadds }) => [
                name,
                ...coadds.flatMap(({ filter, ref }) => [ref.fileSetName, previewId(name, filter)]),
            ]),
        );
        textures.retain(owners);
        meshes.retain(owners);
        // σ arrives with the manifest, so a chunk, drawn only once its coadd has one, always finds its level's grid.
        scene.cells.forEach(({ coadds }) =>
            coadds.forEach(({ manifest }) => manifest && textures.uploadSigma(manifest)),
        );
        changed();
    }

    return {
        setScene,
        uploadLevel(chunk) {
            textures.uploadLevel(chunk);
            changed();
        },
        uploadPreview(cell, filter, grey) {
            textures.uploadPreview(cell, filter, grey);
            changed();
        },
        evict(keys) {
            const ids = keys.map(chunkId);
            textures.evict(ids);
            meshes.evict(ids);
            changed();
        },
        setDisplay(display) {
            state.display = display;
            changed();
        },
        clear: () => setScene(OVERLAY_EMPTY_SCENE),
        destroy() {
            stop();
            textures.clear();
            meshes.clear();
            device.destroy();
            canvas.remove();
        },
        lost,
    };
}
