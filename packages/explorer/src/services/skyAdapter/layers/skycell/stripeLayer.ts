import A from 'aladin-lite';
import type { AladinInstance } from 'aladin-lite';
import { inertShape } from '../../aladin/inertShape';
import {
    STRIPE_COLOR_TOKEN,
    STRIPE_LINE_WIDTH,
    STRIPE_OVERLAY_NAME,
    STRIPE_PATTERN_REPEAT,
    STRIPE_STROKE,
    STRIPE_TILE_PX,
} from './stripeLayer.constants';
import type { StripeLayer } from '../../../../@types/layers/StripeLayer';

/**
 * One diagonal per tile, plus the two corner stubs of its neighbours' diagonals, so the repeat joins with no
 * gap. Screen-anchored: a panned cell slides over still lines, which is fine for "nothing here".
 */
function hatch(): CanvasPattern {
    const tile = document.createElement('canvas');
    tile.width = tile.height = STRIPE_TILE_PX;
    // A fresh canvas always gives a 2d context, and a non-empty one always a pattern.
    const g = tile.getContext('2d')!;
    const n = STRIPE_TILE_PX;
    g.strokeStyle = getComputedStyle(document.documentElement)
        .getPropertyValue(STRIPE_COLOR_TOKEN)
        .trim();
    g.lineWidth = STRIPE_LINE_WIDTH;
    g.beginPath();
    for (const offset of [-n, 0, n]) {
        g.moveTo(offset, n);
        g.lineTo(offset + n, 0);
    }
    g.stroke();
    return g.createPattern(tile, STRIPE_PATTERN_REPEAT)!;
}

/** Add it before the hover and highlight layers: overlays draw in the order added, so both stay on top. */
export function createStripeLayer(aladin: AladinInstance): StripeLayer {
    const pattern = hatch();
    const overlay = A.graphicOverlay({ color: STRIPE_STROKE, name: STRIPE_OVERLAY_NAME });
    aladin.addOverlay(overlay);
    return {
        set(skycells) {
            overlay.removeAll();
            overlay.addFootprints(
                skycells.map((cell) =>
                    inertShape(
                        A.polygon(cell.corners, {
                            color: STRIPE_STROKE,
                            fillColor: pattern,
                            fill: true, // Aladin draws fillColor only when fill is set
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
