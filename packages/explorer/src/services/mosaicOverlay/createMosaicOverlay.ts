import type { MosaicOverlay } from '../../@types/overlay/MosaicOverlay';
import type { OverlayHost } from '../../@types/overlay/OverlayHost';
import type { OverlayScene } from '../../@types/overlay/OverlayScene';
import { initGpu } from '../gpu/initGpu';
import { CLIP_INSPECT_OFF } from '../../utils/mosaic/histogram/histogram.constants';
import type { OverlayState } from './@types/OverlayState';
import { startFrameLoop } from './gpu/frameLoop';
import { createHistogramReadback } from './gpu/histogramReadback';
import { createSceneMeshes } from './gpu/sceneMeshes';
import { createTextures } from './gpu/textures';
import {
    OVERLAY_CANVAS_STYLE,
    OVERLAY_EMPTY_SCENE,
    OVERLAY_INITIAL_OPACITY,
} from './mosaicOverlay.constants';
import { chunkId } from '../../utils/levels/chunkId';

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
    const state: OverlayState = {
        scene: OVERLAY_EMPTY_SCENE,
        display: null,
        opacity: OVERLAY_INITIAL_OPACITY,
        inspect: CLIP_INSPECT_OFF,
        dirty: true,
    };
    const textures = createTextures(device);
    const meshes = createSceneMeshes(device);
    const readback = createHistogramReadback(device);
    const stop = startFrameLoop(gpu, host, state, textures, meshes, readback);
    const changed = () => {
        state.dirty = true;
    };
    const lost = new Promise<void>((resolve) => {
        void device.lost.then(() => {
            stop();
            resolve();
        });
    });

    function setScene(scene: OverlayScene): void {
        state.scene = scene;
        // The caches own a chunk's texture and mesh by its fileSetName.
        const owners = new Set(
            scene.cells.flatMap(({ coadds }) => coadds.map(({ ref }) => ref.fileSetName)),
        );
        textures.retain(owners);
        meshes.retain(owners);
        changed();
    }

    return {
        setScene,
        uploadLevel(chunk) {
            textures.uploadLevel(chunk);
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
        setOpacity(opacity) {
            state.opacity = opacity;
            changed();
        },
        setInspect(inspect) {
            state.inspect = inspect;
            changed();
        },
        subscribe: readback.subscribe,
        clear: () => setScene(OVERLAY_EMPTY_SCENE),
        lost,
    };
}
