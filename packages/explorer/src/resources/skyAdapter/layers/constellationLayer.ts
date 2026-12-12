import A from 'aladin-lite';
import { splitAtRaSeam } from '../../../utils/sky/splitAtRaSeam';
import { inertShape } from '../inertShape';
import {
    CONSTELLATION_LABEL_COLOR,
    CONSTELLATION_LABEL_FONT,
    CONSTELLATION_LINE_COLOR,
    CONSTELLATION_LINE_WIDTH,
    CONSTELLATION_LINES_URL,
    CONSTELLATION_NAMES_URL,
    CONSTELLATION_OVERLAY_NAME,
} from './constellationLayer.constants';
import type { AladinCatalog, AladinInstance, AladinOverlay } from 'aladin-lite';
import type { ConstellationLines } from '../../../@types/layers/ConstellationLines';
import type { ConstellationNames } from '../../../@types/layers/ConstellationNames';

/** Stick figures and names, fetched the first time the layer is shown. */
export function createConstellationLayer(aladin: AladinInstance): (visible: boolean) => void {
    let visible = false;
    let loading = false;
    let parts: (AladinOverlay | AladinCatalog)[] = [];
    const apply = () => parts.forEach((p) => (visible ? p.show() : p.hide()));

    async function load() {
        const [lines, names]: [ConstellationLines, ConstellationNames] = await Promise.all([
            fetch(CONSTELLATION_LINES_URL).then((r) => r.json()),
            fetch(CONSTELLATION_NAMES_URL).then((r) => r.json()),
        ]);
        const overlay = A.graphicOverlay({
            color: CONSTELLATION_LINE_COLOR,
            lineWidth: CONSTELLATION_LINE_WIDTH,
            name: CONSTELLATION_OVERLAY_NAME,
        });
        overlay.addFootprints(
            Object.values(lines)
                .flat()
                .flatMap(splitAtRaSeam)
                .map((piece) =>
                    inertShape(
                        A.polyline(piece, {
                            color: CONSTELLATION_LINE_COLOR,
                            lineWidth: CONSTELLATION_LINE_WIDTH,
                        }),
                    ),
                ),
        );
        // A catalog is the one Aladin object that draws text; its marker is 1 px, effectively none.
        const labels = A.catalog({
            name: CONSTELLATION_OVERLAY_NAME,
            sourceSize: 1,
            displayLabel: true,
            labelColumn: 'name',
            labelColor: CONSTELLATION_LABEL_COLOR,
            labelFont: CONSTELLATION_LABEL_FONT,
            readOnly: true,
        });
        labels.addSources(
            Object.values(names).map(({ name, position: [ra, dec] }) =>
                A.source(((ra % 360) + 360) % 360, dec, { name }),
            ),
        );
        aladin.addOverlay(overlay);
        aladin.addCatalog(labels);
        parts = [overlay, labels];
        apply();
    }

    return (next) => {
        visible = next;
        if (next && !loading) {
            loading = true;
            load().catch((error) => {
                loading = false; // the next toggle retries
                console.error('constellations failed to load:', error);
            });
        }
        apply();
    };
}
