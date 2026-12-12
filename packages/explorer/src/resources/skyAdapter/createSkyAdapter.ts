import A from 'aladin-lite';
import type { AladinOverlay, AladinSelection, AladinShape } from 'aladin-lite';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import type { SkyEvent } from '../../@types/sky/SkyEvent';
import type { SkyPolygon } from '../../@types/sky/SkyPolygon';
import {
    EDGE_SAMPLES_PER_SIDE,
    POINT_PROBE_RADIUS_DEG,
} from '../../utils/selection/selection.constants';
import { selectSkycellsInPolygon } from '../../utils/selection/selectSkycellsInPolygon';
import {
    BACKDROP_SURVEY,
    HIGHLIGHT_COLOR,
    HIGHLIGHT_LINE_WIDTH,
    HIGHLIGHT_OVERLAY_NAME,
    INITIAL_FOV_DEG,
    OUTLINE_LINE_WIDTH,
    OUTLINE_OVERLAY_PREFIX,
    MOC_COLOR,
    MOC_NAME,
    MOC_OPACITY,
    SKY_PROJECTION,
} from './createSkyAdapter.constants';
import { makeGotoName } from './gotoName';
import { OUTLINE_MAX_RADIUS_DEG } from '../../utils/sky/sky.constants';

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
    let cells: Skycell[] = [];
    const outlineOverlays = new Map<string, AladinOverlay>();
    let outlinesShown = false;

    // Outlines hide above the radius the saga fetches for, so the MOC alone shows (and hover is silent) there.
    function reportView(fovDeg: number) {
        const [ra, dec] = aladin.getRaDec();
        const aspect = host.clientHeight / host.clientWidth;
        const radius = Math.hypot(fovDeg, fovDeg * aspect) / 2; // half the view diagonal
        outlinesShown = radius <= OUTLINE_MAX_RADIUS_DEG;
        outlineOverlays.forEach((o) => (outlinesShown ? o.show() : o.hide()));
        emit({ kind: 'view', center: [ra, dec], radius });
    }
    let currentFov = INITIAL_FOV_DEG;
    aladin.on('zoomChanged', (fov) => {
        currentFov = fov;
        reportView(fov);
    });
    aladin.on('positionChanged', () => reportView(currentFov));
    const highlight = A.graphicOverlay({
        color: HIGHLIGHT_COLOR,
        lineWidth: HIGHLIGHT_LINE_WIDTH,
        name: HIGHLIGHT_OVERLAY_NAME,
    });
    aladin.addOverlay(highlight);
    let highlightShapes: AladinShape[] = [];

    // Aladin hit-tests polygon strokes only, so hover and click ask which skycell contains the pointer.
    function skycellAt(ra: number | null, dec: number | null): string | null {
        if (!outlinesShown || ra === null || dec === null) return null;
        const r = POINT_PROBE_RADIUS_DEG;
        const probe: SkyPolygon = [
            [ra, dec + r],
            [ra - r, dec - r],
            [ra + r, dec - r],
        ];
        return selectSkycellsInPolygon(cells, probe)[0]?.name ?? null;
    }

    let hovered: string | null = null;
    aladin.on('mouseMove', ({ ra, dec }) => {
        const name = skycellAt(ra, dec);
        if (name === hovered) return;
        hovered = name;
        emit({ kind: 'hover', skycell: name });
    });
    aladin.on('click', ({ ra, dec, isDragging }) => {
        if (!isDragging) emit({ kind: 'click', skycell: skycellAt(ra, dec) });
    });

    // pix2world throws or returns nothing off the projection, depending on the path taken.
    function worldAt(x: number, y: number): [number, number] | null {
        try {
            return aladin.pix2world(x, y) ?? null;
        } catch {
            return null;
        }
    }

    // Four samples per edge keep the box's curved sky outline; null when any sample is off the projection.
    function sampleRect({ x, y, w, h }: AladinSelection): SkyPolygon | null {
        const corners = [
            [x, y],
            [x + w, y],
            [x + w, y + h],
            [x, y + h],
        ];
        const polygon: SkyPolygon = [];
        for (let side = 0; side < corners.length; side++) {
            const [x0, y0] = corners[side];
            const [x1, y1] = corners[(side + 1) % corners.length];
            for (let k = 0; k < EDGE_SAMPLES_PER_SIDE; k++) {
                const t = k / EDGE_SAMPLES_PER_SIDE;
                const point = worldAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
                if (!point) return null;
                polygon.push(point);
            }
        }
        return polygon;
    }

    function shapeFor(cell: Skycell, color: string, lineWidth: number): AladinShape {
        return A.polygon(cell.corners, { color, lineWidth });
    }

    const adapter: SkyAdapter = {
        drawOutlines(skycells, colorOf) {
            outlineOverlays.forEach((overlay) => overlay.removeAll());
            cells = skycells;
            const byColor = new Map<string, Skycell[]>();
            for (const cell of skycells) {
                const color = colorOf(cell);
                const group = byColor.get(color);
                if (group) group.push(cell);
                else byColor.set(color, [cell]);
            }
            for (const [color, cells] of byColor) {
                let overlay = outlineOverlays.get(color);
                if (!overlay) {
                    overlay = A.graphicOverlay({
                        color,
                        lineWidth: OUTLINE_LINE_WIDTH,
                        name: `${OUTLINE_OVERLAY_PREFIX}-${color}`,
                    });
                    outlineOverlays.set(color, overlay);
                    aladin.addOverlay(overlay);
                }
                overlay.addFootprints(
                    cells.map((cell) => shapeFor(cell, color, OUTLINE_LINE_WIDTH)),
                );
            }
            if (!outlinesShown) outlineOverlays.forEach((o) => o.hide());
        },
        async showCoverage(mocUrl) {
            // MOCFromURL only reads FITS; ours is JSON, so it is fetched and handed over parsed.
            const moc = await (await fetch(mocUrl)).json();
            const options = { name: MOC_NAME, color: MOC_COLOR, opacity: MOC_OPACITY, fill: true };
            aladin.addMOC(A.MOCFromJSON(moc, options));
        },
        setHighlight(skycells) {
            highlight.removeAll();
            highlightShapes = skycells.map((cell) =>
                shapeFor(cell, HIGHLIGHT_COLOR, HIGHLIGHT_LINE_WIDTH),
            );
            highlight.addFootprints(highlightShapes);
        },
        beginAreaSelect() {
            aladin.select('rect', (rect) => {
                const polygon = sampleRect(rect);
                if (polygon) emit({ kind: 'area', polygon });
                else adapter.beginAreaSelect();
            });
        },
        endAreaSelect() {
            aladin.fire('default');
        },
        gotoName: makeGotoName(aladin),
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
    return adapter;
}
