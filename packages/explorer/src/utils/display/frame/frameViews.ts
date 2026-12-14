import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LocalContrastStep';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { contrastFrame } from './contrastFrame';

/**
 * The views a frame renders: the screen's, then local contrast's base view unless the step draws the identity
 * (compress 0, detail 1). The overlay draws these and the streaming saga fetches for them, so the two agree.
 */
export function frameViews(
    view: OverlayView,
    contrast: Omit<LocalContrastStep, 'kind'>,
): OverlayView[] {
    if (contrast.compress === 0 && contrast.detail === 1) return [view];
    return [view, contrastFrame(view, contrast.radius).view];
}
