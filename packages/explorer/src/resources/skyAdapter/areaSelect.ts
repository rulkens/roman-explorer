import type { AladinInstance } from 'aladin-lite';
import type { SkyEvent } from '../../@types/sky/SkyEvent';
import { sampleRectEdges } from '../../utils/sky/sampleRectEdges';
import { EDGE_SAMPLES_PER_SIDE } from './areaSelect.constants';

// pix2world throws or returns nothing off the projection, depending on the path taken.
function worldAt(aladin: AladinInstance, x: number, y: number): [number, number] | null {
    try {
        return aladin.pix2world(x, y) ?? null;
    } catch {
        return null;
    }
}

/** Aladin's selector shows the reticle again whenever it finishes or is cancelled; this sky never wants one. */
const hideReticle = (aladin: AladinInstance) => aladin.showReticle(false);

/** One rectangle drag at a time; a drag with a corner off the projection emits nothing and re-arms. */
export function createAreaSelect(
    aladin: AladinInstance,
    emit: (e: SkyEvent) => void,
): { begin(): void; end(): void } {
    function begin() {
        aladin.select('rect', (rect) => {
            const polygon = sampleRectEdges(
                rect,
                (x, y) => worldAt(aladin, x, y),
                EDGE_SAMPLES_PER_SIDE,
            );
            // The selector re-shows the reticle right after this callback returns.
            queueMicrotask(() => hideReticle(aladin));
            if (polygon) emit({ kind: 'area', polygon });
            else begin();
        });
    }
    return {
        begin,
        end() {
            aladin.fire('default');
            hideReticle(aladin);
        },
    };
}
