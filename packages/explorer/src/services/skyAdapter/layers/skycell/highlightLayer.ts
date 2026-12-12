import A from 'aladin-lite';
import type { AladinInstance } from 'aladin-lite';
import { inertShape } from '../../aladin/inertShape';
import {
    HIGHLIGHT_COLOR,
    HIGHLIGHT_LINE_WIDTH,
    HIGHLIGHT_OVERLAY_NAME,
} from './highlightLayer.constants';
import type { HighlightLayer } from '../../../../@types/layers/HighlightLayer';

export function createHighlightLayer(aladin: AladinInstance): HighlightLayer {
    const overlay = A.graphicOverlay({
        color: HIGHLIGHT_COLOR,
        lineWidth: HIGHLIGHT_LINE_WIDTH,
        name: HIGHLIGHT_OVERLAY_NAME,
    });
    aladin.addOverlay(overlay);
    return {
        set(skycells) {
            overlay.removeAll();
            overlay.addFootprints(
                skycells.map((cell) =>
                    inertShape(
                        A.polygon(cell.corners, {
                            color: HIGHLIGHT_COLOR,
                            lineWidth: HIGHLIGHT_LINE_WIDTH,
                        }),
                    ),
                ),
            );
        },
        setVisible(visible) {
            if (visible) overlay.show();
            else overlay.hide();
        },
    };
}
