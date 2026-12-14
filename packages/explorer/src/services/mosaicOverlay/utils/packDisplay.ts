import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { ClipInspect } from '../../../@types/overlay/histogram/ClipInspect';
import type { ClipSide } from '../../../@types/overlay/histogram/ClipSide';
import type { OverlayDraw } from '../@types/OverlayDraw';
import type { PackedDisplay } from '../@types/PackedDisplay';
import {
    ANCHOR_RECORD_FLOATS,
    COLORMAP_CODES,
    COMBINE_CODES,
    CURVE_CODES,
    DISPLAY_BYTES,
    RECORD_STRIDE_FLOATS,
    MIN_SPREAD,
    MIN_STRETCH_SPAN,
    SOFTEN_CODES,
} from '../mosaicOverlay.constants';
import { MIN_FILTER_GAIN } from '../../../utils/display/display.constants';
import { CLIP_INSPECT_BITS } from '../../../utils/mosaic/histogram/histogram.constants';

/**
 * The display row every pass but the blur binds, one Layer record per draw and one Group record (its weight) per colour group,
 * each at the dynamic-offset stride (layouts: shaders/lib/display.wesl, accumulate/io.wesl, mix/io.wesl). σ goes over the MJy/sr spread, so it is
 * normalised like n. `planDraws` plans no draw whose filter has no layer; the guard below only narrows the type. `anchors`
 * holds one Anchor record per balance anchor, packed tight (a storage array), its group's weight beside it.
 * `opacity` and `inspect` (the clip overlay) are the viewer's, not the recipe's, so they come beside the row, not in it.
 */
export function packDisplay(
    display: MosaicDisplay,
    opacity: number,
    inspect: ClipInspect,
    draws: OverlayDraw[],
): PackedDisplay {
    const { curve, black, white, softness, soften, noiseSigmas } = display.stretch;
    const row = new Float32Array(DISPLAY_BYTES / 4);
    const words = new Uint32Array(row.buffer);
    words.set([
        CURVE_CODES[curve],
        COMBINE_CODES[display.combine],
        COLORMAP_CODES[display.colormap ?? 'none'],
    ]);
    row.set([black, Math.max(white, black + MIN_STRETCH_SPAN), softness, display.gain, opacity], 3);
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
    row[33] = display.chroma.fade;
    words[34] = (Object.keys(CLIP_INSPECT_BITS) as ClipSide[])
        .filter((side) => inspect[side])
        .reduce((code, side) => code | CLIP_INSPECT_BITS[side], 0);

    const layers = new Float32Array(draws.length * RECORD_STRIDE_FLOATS);
    draws.forEach(({ anchor, filter, background, level }, k) => {
        const layer = display.layers.find((l) => l.filter === filter);
        if (!layer) return;
        const spread = Math.max(layer.spread, MIN_SPREAD);
        layers.set(
            [
                ...anchor,
                layer.luminance,
                ...background,
                layer.sky,
                spread,
                Math.max(layer.gain, MIN_FILTER_GAIN),
                (layer.sigmas[0] ?? NaN) / spread,
                (layer.sigmas[level] ?? NaN) / spread,
            ],
            k * RECORD_STRIDE_FLOATS,
        );
    });
    const groups = new Float32Array(display.groupWeights.length * RECORD_STRIDE_FLOATS);
    display.groupWeights.forEach((weight, g) => groups.set(weight, g * RECORD_STRIDE_FLOATS));
    const balance = display.balance ?? [];
    const anchors = new Float32Array(balance.length * ANCHOR_RECORD_FLOATS);
    const anchorGroups = new Int32Array(anchors.buffer);
    balance.forEach(({ group, luminance, p50, low, spread, sigma }, k) => {
        const at = k * ANCHOR_RECORD_FLOATS;
        const clamped = Math.max(spread, MIN_SPREAD);
        anchors.set(display.groupWeights[group], at);
        anchorGroups[at + 3] = group;
        anchors.set([p50, low, clamped, sigma / clamped, luminance], at + 4);
    });
    return { display: row, layers, groups, anchors };
}
