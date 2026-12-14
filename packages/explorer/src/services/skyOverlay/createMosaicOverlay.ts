import type { MosaicOverlay } from '../../@types/overlay/MosaicOverlay';
import type { OverlayHost } from '../../@types/overlay/OverlayHost';
import type { OverlayScene } from '../../@types/overlay/OverlayScene';
import { requestGpuDevice } from '../gpu/requestGpuDevice';
import { createOverlayRenderer } from '../mosaicOverlay/createOverlayRenderer';
import { CLIP_INSPECT_OFF } from '../../utils/mosaic/histogram/histogram.constants';
import type { OverlayState } from './@types/OverlayState';
import { startFrameLoop } from './loop/frameLoop';
import {
    OVERLAY_CANVAS_STYLE,
    OVERLAY_EMPTY_SCENE,
    OVERLAY_INITIAL_OPACITY,
} from './skyOverlay.constants';

/**
 * The WebGPU mosaic over the sky: a canvas through `host`, a renderer on the device, and a frame loop that draws
 * from the latest scene and display. Create it after `A.aladin()` (see `startFrameLoop`); it never listens to
 * Aladin's events. Rejects when WebGPU or an adapter is missing, before touching the host.
 */
export async function createMosaicOverlay(host: OverlayHost): Promise<MosaicOverlay> {
    const canvas = document.createElement('canvas');
    Object.assign(canvas.style, OVERLAY_CANVAS_STYLE);
    const device = await requestGpuDevice();
    // lib.dom has no 'webgpu' overload of HTMLCanvasElement.getContext (OffscreenCanvas has one).
    const context = canvas.getContext('webgpu') as GPUCanvasContext | null;
    if (!context) throw new Error('the canvas already holds another kind of context');
    const format = navigator.gpu.getPreferredCanvasFormat();
    // Premultiplied: no-data pixels are (0, 0, 0, 0) and Aladin shows through.
    context.configure({ device, format, alphaMode: 'premultiplied' });
    host.insertCanvas(canvas);
    const state: OverlayState = {
        scene: OVERLAY_EMPTY_SCENE,
        display: null,
        opacity: OVERLAY_INITIAL_OPACITY,
        inspect: CLIP_INSPECT_OFF,
        dirty: true,
    };
    const renderer = createOverlayRenderer(device, format);
    const stop = startFrameLoop({ context, canvas }, host, state, renderer);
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
        renderer.retain(
            new Set(scene.cells.flatMap(({ coadds }) => coadds.map(({ ref }) => ref.fileSetName))),
        );
        changed();
    }

    return {
        setScene,
        uploadLevel(chunk) {
            renderer.uploadLevel(chunk);
            changed();
        },
        evict(keys) {
            renderer.evict(keys);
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
        subscribe: renderer.subscribe,
        clear: () => setScene(OVERLAY_EMPTY_SCENE),
        lost,
    };
}
