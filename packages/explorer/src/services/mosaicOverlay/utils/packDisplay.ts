import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import type { OverlayDraw } from '../@types/OverlayDraw';
import type { PackedDisplay } from '../@types/PackedDisplay';
import {
    COLORMAP_CODES,
    COMBINE_CODES,
    CURVE_CODES,
    DISPLAY_BYTES,
    LAYER_STRIDE_FLOATS,
    MIN_SPREAD,
    MIN_STRETCH_SPAN,
    PREVIEW_SKY,
    PREVIEW_SPREAD,
} from '../mosaicOverlay.constants';

/**
 * The display row both passes bind, and one Layer record per draw at the dynamic-offset stride (layouts:
 * overlayShaders.constants). A preview swaps its layer's sky and spread for the preview constants and takes no
 * tile offset. A draw whose filter has no layer stays zero (weight 0: it adds nothing).
 */
export function packDisplay(display: MosaicDisplay, draws: OverlayDraw[]): PackedDisplay {
    const { curve, black, white, softness } = display.stretch;
    const row = new Float32Array(DISPLAY_BYTES / 4);
    new Uint32Array(row.buffer, 0, 3).set([
        CURVE_CODES[curve],
        COMBINE_CODES[display.combine],
        COLORMAP_CODES[display.colormap ?? 'none'],
    ]);
    row.set(
        [black, Math.max(white, black + MIN_STRETCH_SPAN), softness, display.gain, display.opacity],
        3,
    );

    const layers = new Float32Array(draws.length * LAYER_STRIDE_FLOATS);
    draws.forEach(({ anchor, filter, fileSetName }, k) => {
        const layer = display.layers.find((l) => l.filter === filter);
        if (!layer) return;
        const preview = fileSetName === null;
        layers.set(
            [
                ...anchor,
                preview ? 0 : (display.offsets[fileSetName] ?? 0),
                ...layer.weight,
                preview ? PREVIEW_SKY : layer.sky,
                preview ? PREVIEW_SPREAD : Math.max(layer.spread, MIN_SPREAD),
                layer.gain,
                preview ? 1 : 0,
            ],
            k * LAYER_STRIDE_FLOATS,
        );
    });
    return { display: row, layers };
}
