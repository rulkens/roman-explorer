import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import { CURVE_KNOTS } from '../../../processingRecipes/steps/finish/toneStep.constants';
import {
    CHROMA_IDENTITY,
    LOCAL_CONTRAST_IDENTITY,
    SATURATION_IDENTITY,
    TONE_IDENTITY,
} from '../../display/display.constants';
import { monotoneTangents } from '../../display/monotoneTangents';

/**
 * The row reduced to `filter` alone, rendering grey: its input fields kept, one white group, every finish field at
 * its identity. Built field by field, never by spread, so a new MosaicDisplay field fails the typecheck here until
 * someone says which side it falls on.
 */
export function soloDisplay(display: MosaicDisplay, filter: FilterId): MosaicDisplay {
    const { kind: _tone, ...tone } = TONE_IDENTITY;
    const { kind: _saturation, ...saturation } = SATURATION_IDENTITY;
    const { kind: _localContrast, ...localContrast } = LOCAL_CONTRAST_IDENTITY;
    return {
        layers: display.layers
            .filter((layer) => layer.filter === filter)
            .map((layer) => ({ ...layer, group: 0, luminance: 0 })),
        groupWeights: [[1, 1, 1]],
        stretch: display.stretch,
        combine: display.combine,
        colormap: null,
        offsets: display.offsets,
        planes: display.planes,
        fade: display.fade,
        gain: 1,
        luminance: 0,
        tone: { ...tone, tangents: monotoneTangents(tone.curve, 1 / (CURVE_KNOTS - 1)) },
        saturation,
        localContrast,
        chroma: CHROMA_IDENTITY,
        balance: null,
    };
}
