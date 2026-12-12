import A from 'aladin-lite';
import type { AladinInstance, AladinOverlay } from 'aladin-lite';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { selectSkycellsInPolygon } from '../../../../utils/selection/selectSkycellsInPolygon';
import { pointProbe } from '../../../../utils/sky/pointProbe';
import { OUTLINE_MAX_RADIUS_DEG } from '../../../../utils/sky/sky.constants';
import { groupByColor } from '../../../../utils/skycells/groupByColor';
import { inertShape } from '../../inertShape';
import { OUTLINE_LINE_WIDTH, OUTLINE_OVERLAY_PREFIX } from './outlineLayer.constants';
import type { OutlineLayer } from '../../../../@types/layers/OutlineLayer';

export function createOutlineLayer(aladin: AladinInstance): OutlineLayer {
    let hideListener = () => {};
    const overlays = new Map<string, AladinOverlay>();
    let cells: Skycell[] = [];
    let shown = false;
    let enabled = true;
    let inRange = false;
    const update = () => {
        const wasShown = shown;
        shown = enabled && inRange;
        overlays.forEach((o) => (shown ? o.show() : o.hide()));
        if (wasShown && !shown) hideListener();
    };
    return {
        onHide(listener) {
            hideListener = listener;
        },
        draw(skycells, colorOf) {
            overlays.forEach((overlay) => overlay.removeAll());
            cells = skycells;
            for (const [color, group] of groupByColor(skycells, colorOf)) {
                let overlay = overlays.get(color);
                if (!overlay) {
                    overlay = A.graphicOverlay({
                        color,
                        lineWidth: OUTLINE_LINE_WIDTH,
                        name: `${OUTLINE_OVERLAY_PREFIX}-${color}`,
                    });
                    overlays.set(color, overlay);
                    aladin.addOverlay(overlay);
                }
                overlay.addFootprints(
                    group.map((cell) =>
                        inertShape(
                            A.polygon(cell.corners, { color, lineWidth: OUTLINE_LINE_WIDTH }),
                        ),
                    ),
                );
            }
            if (!shown) overlays.forEach((o) => o.hide());
        },
        setViewRadius(radius) {
            inRange = radius <= OUTLINE_MAX_RADIUS_DEG;
            update();
        },
        setVisible(visible) {
            enabled = visible;
            update();
        },
        cellAt(ra, dec) {
            if (!shown || ra === null || dec === null) return null;
            return selectSkycellsInPolygon(cells, pointProbe(ra, dec))[0]?.name ?? null;
        },
    };
}
