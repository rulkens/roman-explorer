import type { CombineStep } from '@roman-explorer/shared/@types/recipe/steps/CombineStep';
import type { StretchStep } from '@roman-explorer/shared/@types/recipe/steps/StretchStep';
import type { LayerParams } from '../overlay/LayerParams';

/**
 * How the mosaic on the sky is drawn, as opposed to which tiles it holds: changing it never rebuilds a
 * tile. `offsets` are MJy/sr by fileSetName, `{}` when the recipe has no background step.
 */
export type MosaicDisplay = {
    layers: LayerParams[];
    stretch: Omit<StretchStep, 'kind'>;
    combine: CombineStep['mode'];
    colormap: 'afmhot' | 'grey' | null;
    offsets: Record<string, number>;
    /** Fade k in σ; null when the recipe has no fade step. */
    fade: number | null;
    gain: number;
    opacity: number;
};
