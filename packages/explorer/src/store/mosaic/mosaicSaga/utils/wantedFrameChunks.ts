import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LocalContrastStep';
import type { OverlayScene } from '../../../../@types/overlay/OverlayScene';
import type { OverlayView } from '../../../../@types/overlay/OverlayView';
import { frameViews } from '../../../../utils/display/frame/frameViews';
import { fullWindow } from '../../../../utils/display/frame/fullWindow';
import { windowView } from '../../../../utils/display/frame/windowView';
import { wantedChunks } from './wantedChunks';

/** The chunks every view the live frame (the whole of it) draws wants, screen first; levelWants drops the ones both ask for. */
export function wantedFrameChunks(
    scene: OverlayScene,
    view: OverlayView,
    contrast: Omit<LocalContrastStep, 'kind'>,
): ChunkKey[] {
    return frameViews(view, fullWindow(view), contrast).flatMap((drawn) =>
        wantedChunks(scene, windowView(drawn.view, drawn.window)),
    );
}
