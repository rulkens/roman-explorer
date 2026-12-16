import type { OverlayScene } from '../../@types/overlay/OverlayScene';

export const OVERLAY_EMPTY_SCENE: OverlayScene = { cells: [] };
/** Until layersSaga sets the store's, which it does as the sky starts. */
export const OVERLAY_INITIAL_OPACITY = 1;
/** Laid over the sky where `OverlayHost.insertCanvas` puts it; input goes through to Aladin. */
export const OVERLAY_CANVAS_STYLE: Partial<CSSStyleDeclaration> = {
    position: 'absolute',
    left: '0',
    top: '0',
    pointerEvents: 'none',
};
