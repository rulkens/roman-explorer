import A from 'aladin-lite';
import type { AladinInstance } from 'aladin-lite';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { inertShape } from '../../inertShape';
import {
    HOVER_COLOR,
    HOVER_FILL_COLOR,
    HOVER_LINE_WIDTH,
    HOVER_OVERLAY_NAME,
} from './hoverLayer.constants';

export type HoverLayer = {
    set(skycell: Skycell | null): void;
};

/** Add it before the highlight layer: overlays draw in the order added, so the selection stays on top. */
export function createHoverLayer(aladin: AladinInstance): HoverLayer {
    const overlay = A.graphicOverlay({
        color: HOVER_COLOR,
        lineWidth: HOVER_LINE_WIDTH,
        name: HOVER_OVERLAY_NAME,
    });
    aladin.addOverlay(overlay);
    return {
        set(skycell) {
            overlay.removeAll();
            if (!skycell) return;
            overlay.addFootprints([
                inertShape(
                    A.polygon(skycell.corners, {
                        color: HOVER_COLOR,
                        lineWidth: HOVER_LINE_WIDTH,
                        fillColor: HOVER_FILL_COLOR,
                        fill: true, // Aladin draws fillColor only when fill is set
                    }),
                ),
            ]);
        },
    };
}
