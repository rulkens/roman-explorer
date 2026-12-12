import A from 'aladin-lite';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import type { SkyEvent } from '../../@types/sky/SkyEvent';
import { createAreaSelect } from './areaSelect';
import { showCoverage } from './layers/coverageLayer';
import { BACKDROP_SURVEY, INITIAL_FOV_DEG, SKY_PROJECTION } from './createSkyAdapter.constants';
import { createHighlightLayer } from './layers/highlightLayer';
import { createOutlineLayer } from './layers/outlineLayer';
import { watchPointer } from './pointerEvents';
import { watchView } from './viewEvents';

// StrictMode mounts an effect twice on the same element; Aladin must be built into it once.
const adapters = new WeakMap<HTMLElement, Promise<SkyAdapter>>();

export function createSkyAdapter(host: HTMLElement): Promise<SkyAdapter> {
    let adapter = adapters.get(host);
    if (!adapter) {
        adapter = buildSkyAdapter(host);
        adapters.set(host, adapter);
    }
    return adapter;
}

async function buildSkyAdapter(host: HTMLElement): Promise<SkyAdapter> {
    await A.init;
    const aladin = A.aladin(host, {
        survey: BACKDROP_SURVEY,
        projection: SKY_PROJECTION,
        fov: INITIAL_FOV_DEG,
        showZoomControl: false,
        showLayersControl: false,
        showFullscreenControl: false,
        showSettingsControl: false,
        showShareControl: false,
        showContextMenu: false,
        showFrame: false,
        showStatusBar: false,
        showCooGridControl: false,
        showProjectionControl: false,
        showSimbadPointerControl: false,
        showCooLocation: false,
        showFov: false,
        showReticle: false,
    });

    const listeners = new Set<(e: SkyEvent) => void>();
    const emit = (e: SkyEvent) => listeners.forEach((l) => l(e));

    const outlines = createOutlineLayer(aladin, () => pointer.clearHover());
    const pointer = watchPointer(aladin, outlines.cellAt, emit);
    const area = createAreaSelect(aladin, emit);
    const setHighlight = createHighlightLayer(aladin);
    watchView(aladin, host, INITIAL_FOV_DEG, (center, radius) => {
        outlines.setViewRadius(radius);
        emit({ kind: 'view', center, radius });
    });

    return {
        drawOutlines: outlines.draw,
        showCoverage: (mocUrl) => showCoverage(aladin, mocUrl),
        setHighlight,
        beginAreaSelect: area.begin,
        endAreaSelect: area.end,
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
}
