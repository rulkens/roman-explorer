import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LocalContrastStep';
import type { FrameView } from '../../../@types/overlay/frame/FrameView';
import type { PixelWindow } from '../../../@types/overlay/frame/PixelWindow';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { contrastFrame } from './contrastFrame';

/**
 * The views a frame renders for `window` of it: the screen's, then local contrast's base view unless the step draws
 * the identity (compress 0, detail 1). The overlay draws these and the streaming saga fetches for them, so the two
 * agree.
 */
export function frameViews(
    view: OverlayView,
    window: PixelWindow,
    contrast: Omit<LocalContrastStep, 'kind'>,
): FrameView[] {
    const screen = { view, window };
    if (contrast.compress === 0 && contrast.detail === 1) return [screen];
    const base = contrastFrame(view, window, contrast.radius);
    return [screen, { view: base.view, window: base.window }];
}
