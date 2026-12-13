import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import type { OverlayDraw } from '../@types/OverlayDraw';
import type { PackedDisplay } from '../@types/PackedDisplay';
import {
    ANCHOR_RECORD_FLOATS,
    COLORMAP_CODES,
    COMBINE_CODES,
    CURVE_CODES,
    DISPLAY_BYTES,
    LUMINANCE_GROUP_CODE,
    RECORD_STRIDE_FLOATS,
    MIN_FILTER_GAIN,
    MIN_SPREAD,
    MIN_STRETCH_SPAN,
    SOFTEN_CODES,
} from '../mosaicOverlay.constants';
import { previewLevels } from './previewLevels';

/**
 * The display row every pass but the blur binds, one Layer record per draw and one Group record (its weight) per colour group,
 * each at the dynamic-offset stride (layouts: overlayShaders.constants). A preview carries its sky, spread and tile
 * offset in preview units (`previewLevels`), from its coadd's histogram once the layer is measured, else from its own
 * sky. σ goes over the MJy/sr spread, so it is normalised like n and a preview softens like a chunk; a preview draws
 * no fade. `planDraws` plans no draw whose filter has no layer; the guard below only narrows the type. `anchors`
 * holds one Anchor record per balance anchor, packed tight (a storage array), its group's weight beside it.
 */
export function packDisplay(display: MosaicDisplay, draws: OverlayDraw[]): PackedDisplay {
    const { curve, black, white, softness, soften, noiseSigmas } = display.stretch;
    const row = new Float32Array(DISPLAY_BYTES / 4);
    const words = new Uint32Array(row.buffer);
    words.set([
        CURVE_CODES[curve],
        COMBINE_CODES[display.combine],
        COLORMAP_CODES[display.colormap ?? 'none'],
    ]);
    row.set(
        [black, Math.max(white, black + MIN_STRETCH_SPAN), softness, display.gain, display.opacity],
        3,
    );
    words[8] = SOFTEN_CODES[soften];
    row[9] = noiseSigmas;
    words[10] = display.fade === null ? 0 : 1;
    row[11] = display.fade ?? 0;
    row[12] = display.luminance;
    const { contrast, curve: knots, tangents } = display.tone;
    row.set([...knots.slice(0, 4), ...tangents.slice(0, 4), knots[4], tangents[4]], 16);
    row.set([contrast, display.saturation.saturation, display.saturation.vibrance], 26);
    const { compress, knee, detail } = display.localContrast;
    row.set([compress, knee, detail], 30);
    row[29] = display.balance ? 1 : 0;

    const layers = new Float32Array(draws.length * RECORD_STRIDE_FLOATS);
    draws.forEach(({ anchor, filter, fileSetName, histogram, previewSky, level }, k) => {
        const layer = display.layers.find((l) => l.filter === filter);
        if (!layer) return;
        const offset = display.offsets[fileSetName] ?? 0;
        const spread = Math.max(layer.spread, MIN_SPREAD);
        const preview = previewSky !== null;
        const [sky, scale] = preview
            ? previewLevels(
                  layer.sky + offset,
                  spread,
                  layer.measured ? histogram : null,
                  previewSky,
              )
            : [layer.sky, spread];
        layers.set(
            [
                ...anchor,
                preview ? 0 : offset,
                sky,
                scale,
                Math.max(layer.gain, MIN_FILTER_GAIN),
                preview ? 1 : 0,
                (layer.sigmas[0] ?? NaN) / spread,
                preview ? NaN : (layer.sigmas[level] ?? NaN) / spread,
            ],
            k * RECORD_STRIDE_FLOATS,
        );
    });
    const groups = new Float32Array(display.groupWeights.length * RECORD_STRIDE_FLOATS);
    display.groupWeights.forEach((weight, g) => groups.set(weight, g * RECORD_STRIDE_FLOATS));
    const balance = display.balance ?? [];
    const anchors = new Float32Array(balance.length * ANCHOR_RECORD_FLOATS);
    const anchorGroups = new Int32Array(anchors.buffer);
    balance.forEach(({ group, p50, low, spread, sigma }, k) => {
        const at = k * ANCHOR_RECORD_FLOATS;
        const luminance = group === 'luminance';
        const clamped = Math.max(spread, MIN_SPREAD);
        anchors.set(luminance ? [0, 0, 0] : display.groupWeights[group], at);
        anchorGroups[at + 3] = luminance ? LUMINANCE_GROUP_CODE : group;
        anchors.set([p50, low, clamped, sigma / clamped], at + 4);
    });
    return { display: row, layers, groups, anchors };
}
