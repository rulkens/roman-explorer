import { beforeEach, expect, test, vi } from 'vitest';
import type { AladinInstance } from 'aladin-lite';
import type { MosaicTile } from '../../src/@types/mosaic/MosaicTile';
import { createMosaicLayer } from '../../src/resources/skyAdapter/layers/mosaicLayer';

type Options = { successCallback: () => void; errorCallback: () => void };

vi.mock('aladin-lite', () => ({
    default: { image: (_url: string, options: Options) => ({ ...options, setOpacity: () => {} }) },
}));

const tile = { name: 't', wcs: {}, image: new Blob(['x']) } as unknown as MosaicTile;
const later = () => new Promise((resolve) => setTimeout(resolve, 0));

// Mirrors Aladin 3.9: the success callback fires before the layer is registered, and
// removeImageLayer finds nothing until then and, like the public method, returns undefined.
function fakeAladin() {
    const images = new Map<string, Options>();
    const registered = new Set<string>();
    const aladin = {
        setOverlayImageLayer: (image: Options, layer: string) => images.set(layer, image),
        removeImageLayer: (layer: string) => {
            registered.delete(layer);
        },
    };
    return {
        aladin: aladin as unknown as AladinInstance,
        registered,
        load(layer: string) {
            images.get(layer)!.successCallback();
            queueMicrotask(() => registered.add(layer));
        },
    };
}

beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
});

test('a tile cleared while it was still loading is removed once it registers', async () => {
    const sky = fakeAladin();
    const layer = createMosaicLayer(sky.aladin);
    const shown = layer.show([tile], 1);
    layer.clear();
    sky.load('roman-mosaic-0');
    await shown;
    await later();
    expect(sky.registered.size).toBe(0);
});

test('a tile cleared in the gap between its callback and its registration is removed too', async () => {
    const sky = fakeAladin();
    const layer = createMosaicLayer(sky.aladin);
    const shown = layer.show([tile], 1);
    sky.load('roman-mosaic-0');
    await shown;
    layer.clear();
    await later();
    expect(sky.registered.size).toBe(0);
});

test('a registered tile is removed at once, and its blob URL is released when Aladin has read it', async () => {
    const sky = fakeAladin();
    const layer = createMosaicLayer(sky.aladin);
    const shown = layer.show([tile], 1);
    sky.load('roman-mosaic-0');
    await shown;
    await later();
    expect(sky.registered.size).toBe(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    layer.clear();
    expect(sky.registered.size).toBe(0);
});
