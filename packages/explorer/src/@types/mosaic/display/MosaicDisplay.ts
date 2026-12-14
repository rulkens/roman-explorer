import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ChromaStep } from '@roman-explorer/shared/@types/processingRecipe/steps/colour/ChromaStep';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { CombineStep } from '@roman-explorer/shared/@types/processingRecipe/steps/colour/CombineStep';
import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LocalContrastStep';
import type { SaturationStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/SaturationStep';
import type { StretchStep } from '@roman-explorer/shared/@types/processingRecipe/steps/input/StretchStep';
import type { LayerParams } from '../../overlay/LayerParams';
import type { BackgroundPlane } from '../BackgroundPlane';
import type { AnchorLayer } from './AnchorLayer';
import type { ToneParams } from './ToneParams';

/**
 * How the mosaic on the sky is drawn, as opposed to which tiles it holds.
 * Changing it never rebuilds a tile: the overlay writes it as uniforms.
 * `offsets` are MJy/sr by fileSetName, `{}` when the processing recipe has no background step; `planes` each
 * filter's background plane, `{}` without the gradient step.
 */
export type MosaicDisplay = {
    layers: LayerParams[];
    /** Linear, balanced over the colour groups; index = `LayerParams.group`. */
    groupWeights: Vec3[];
    stretch: Omit<StretchStep, 'kind'>;
    combine: CombineStep['mode'];
    colormap: 'afmhot' | 'grey' | null;
    offsets: Record<string, number>;
    planes: Record<FilterId, BackgroundPlane>;
    /** Fade k in σ; null when the processing recipe has no fade step. */
    fade: number | null;
    gain: number;
    opacity: number;
    /** The luminance step's amount (0–1); 0 when the step is absent. Each layer's own weight is `LayerParams.luminance`. */
    luminance: number;
    /** Identity when the step is absent (contrast 1, straight curve), as is saturation (1, vibrance 0). */
    tone: ToneParams;
    saturation: Omit<SaturationStep, 'kind'>;
    /** Identity (compress 0, detail 1) when the step is absent. */
    localContrast: Omit<LocalContrastStep, 'kind'>;
    /** The colour noise step's params; CHROMA_IDENTITY (radius 0, fade 0) when the step is absent. */
    chroma: Omit<ChromaStep, 'kind'>;
    /** The balance step's anchors, one per mixed filter; null (the identity) without the step or a measured mix. */
    balance: AnchorLayer[] | null;
};
