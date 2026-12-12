import A from 'aladin-lite';
import type { AladinInstance } from 'aladin-lite';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { inertShape } from '../../inertShape';
import {
    HIGHLIGHT_COLOR,
    HIGHLIGHT_LINE_WIDTH,
    HIGHLIGHT_OVERLAY_NAME,
} from './highlightLayer.constants';

export type HighlightLayer = {
    set(skycells: Skycell[]): void;
    setVisible(visible: boolean): void;
};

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
