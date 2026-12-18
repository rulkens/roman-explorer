import A from 'aladin-lite';
import type { LayerId } from '../../@types/layers/LayerId';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import type { SkyEvent } from '../../@types/sky/SkyEvent';
import { watchAreaSelect } from './events/areaSelect';
import { createBackgroundLayer } from './layers/backgroundLayer';
import { createConstellationLayer } from './layers/constellationLayer';
import { createCoverageLayer } from './layers/coverageLayer';
import {
    BACKDROP_SURVEY,
    INITIAL_FOV_DEG,
    SKY_BACKGROUND_COLOR,
    SKY_PROJECTION,
} from './createSkyAdapter.constants';
import { makeGotoName } from './aladin/gotoName';
import { makeOverlayHost } from './aladin/overlayHost';
import { createHoverLayer } from './layers/skycell/hoverLayer';
import { createHighlightLayer } from './layers/skycell/highlightLayer';
import { createOutlineLayer } from './layers/skycell/outlineLayer';
import { createStripeLayer } from './layers/skycell/stripeLayer';
import { keepPanStart } from './aladin/keepPanStart';
import { guardPix2world } from './aladin/guardPix2world';
import { watchPointer } from './events/pointerEvents';
import { watchView } from './events/viewEvents';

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
        backgroundColor: SKY_BACKGROUND_COLOR,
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
        log: false,
        showReticle: false,
    });
    keepPanStart(aladin);
    guardPix2world(aladin);

    const listeners = new Set<(e: SkyEvent) => void>();
    const emit = (e: SkyEvent) => listeners.forEach((l) => l(e));

    const outlines = createOutlineLayer(aladin);
    const pointer = watchPointer(host, aladin, outlines.cellAt, emit);
    outlines.onHide(pointer.clearHover);
    watchAreaSelect(host, aladin, emit, {
        clearHover: pointer.clearHover,
        swallowClick: pointer.swallowClick,
        onTap: (ra, dec) =>
            emit({ kind: 'click', skycell: outlines.cellAt(ra, dec), additive: true }),
    });
    const stripes = createStripeLayer(aladin);
    const hover = createHoverLayer(aladin);
    const highlight = createHighlightLayer(aladin);
    const coverage = createCoverageLayer(aladin);
    // Typed by LayerId, so a new registry row will not compile until it is routed here.
    const layerSetters: Record<LayerId, (visible: boolean) => void> = {
        background: createBackgroundLayer(aladin),
        coverage(visible) {
            coverage.setVisible(visible);
            outlines.setVisible(visible);
            stripes.setVisible(visible);
            highlight.setVisible(visible);
        },
        constellations: createConstellationLayer(aladin),
    };
    const getView = watchView(aladin, host, INITIAL_FOV_DEG, (view) => {
        outlines.setViewRadius(view.radius);
        emit({ kind: 'view', ...view });
    });

    return {
        drawOutlines: outlines.draw,
        getView,
        setView({ center, fovDeg, rotationDeg }) {
            aladin.gotoRaDec(...center);
            aladin.setFoV(fovDeg);
            // After the goto: moving the centre changes the rotation, so the angle is set last.
            aladin.setRotation(rotationDeg);
        },
        showCoverage: coverage.show,
        setCoverageOpacity: coverage.setOpacity,
        setHighlight: highlight.set,
        setStripes: stripes.set,
        setHover: hover.set,
        setLayerVisible: (id, visible) => layerSetters[id](visible),
        gotoName: makeGotoName(aladin),
        overlayHost: makeOverlayHost(aladin),
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
}
