/**
 * Runs in the app page, imported through Vite by pressBench.ts, so it shares the running app's store and saga
 * context: it chooses the field's preset, selects the frame's sky outline as a drawn box would, says how far
 * the mosaic has got and reads the overlay's frame back as a PNG.
 */
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { mosaicOpacityChanged } from '../../../packages/explorer/src/store/layers/actions';
import { processingRecipeChosen } from '../../../packages/explorer/src/store/processingRecipe/actions';
import { selectionChanged } from '../../../packages/explorer/src/store/selection/actions';
import { fetchMissingSaga } from '../../../packages/explorer/src/store/skycells/fetchSkycellsSaga';
import { sagaMiddleware, store } from '../../../packages/explorer/src/store/store';
import { polygonCircle } from '../../../packages/explorer/src/utils/selection/polygonCircle';
import { viewCover } from '../../../packages/explorer/src/utils/sky/viewCover';
import { readOverlay } from '../../seamCheck/page/readOverlay';
import type { BenchStatus } from '../@types/BenchStatus';
import { BENCH_OPACITY } from '../pressBench.constants';

// An opacity write that changes nothing: layersSaga calls setOpacity, which marks the overlay dirty.
const redraw = () => store.dispatch(mosaicOpacityChanged(BENCH_OPACITY));

/** The preset, opaque, over the polygon; the area's skycells fetched as skyEventsSaga does for a drawn box. */
export function benchSetup(preset: string, polygon: Vec2[]): string {
    store.dispatch(processingRecipeChosen(preset));
    redraw();
    store.dispatch(selectionChanged({ kind: 'area', polygon }));
    const circle = polygonCircle(polygon);
    if (!circle) throw new Error('the frame outline has no extent');
    sagaMiddleware.run(fetchMissingSaga, viewCover(circle.centre, circle.radius), 'area');
    return `${preset} over a ${(2 * circle.radius).toFixed(3)} deg area`;
}

export async function benchStatus(): Promise<BenchStatus> {
    const { mosaic, skycells } = store.getState();
    const { data } = await readOverlay(redraw);
    // FNV-1a over a sparse sample: enough to see a chunk land, cheap on a 1600 px frame.
    let hash = 0x811c9dc5;
    for (let i = 0; i < data.length; i += 7) hash = Math.imul(hash ^ data[i], 0x01000193);
    return {
        ready: mosaic.status === 'ready' && mosaic.done === mosaic.total && mosaic.total > 0,
        hash: (hash >>> 0).toString(16),
        detail: `area ${skycells.area.status}, mosaic ${mosaic.status} ${mosaic.done}/${mosaic.total}${mosaic.failed ? `, ${mosaic.failed} failed` : ''}`,
    };
}

/** The overlay's frame (unpremultiplied RGBA, alpha = drawn) as a base64 PNG. */
export async function benchPng(): Promise<string> {
    const image = await readOverlay(redraw);
    const canvas = new OffscreenCanvas(image.width, image.height);
    canvas.getContext('2d')!.putImageData(image, 0, 0);
    const bytes = new Uint8Array(
        await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer(),
    );
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000)
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
}
