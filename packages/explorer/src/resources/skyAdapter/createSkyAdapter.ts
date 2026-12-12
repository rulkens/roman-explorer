import A from 'aladin-lite';
import type { AladinCatalog, AladinOverlay, AladinSelection, AladinShape } from 'aladin-lite';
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
    CENTRE_CATALOG_PREFIX,
    CENTRE_SOURCE_SIZE,
    HIGHLIGHT_COLOR,
    HIGHLIGHT_LINE_WIDTH,
    HIGHLIGHT_OVERLAY_NAME,
    INITIAL_FOV_DEG,
    OUTLINE_LINE_WIDTH,
    OUTLINE_OVERLAY_PREFIX,
    POLYGON_MAX_FOV_DEG,
    SKY_PROJECTION,
} from './createSkyAdapter.constants';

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
    });

    const listeners = new Set<(e: SkyEvent) => void>();
    const emit = (e: SkyEvent) => listeners.forEach((l) => l(e));
    let cells: Skycell[] = [];
    const outlineOverlays = new Map<string, AladinOverlay>();
    const centreCatalogs = new Map<string, AladinCatalog>();
    let currentFov = INITIAL_FOV_DEG;

    function showDetail(fovDeg: number) {
        const polygonsShown = fovDeg <= POLYGON_MAX_FOV_DEG;
        outlineOverlays.forEach((overlay) => (polygonsShown ? overlay.show() : overlay.hide()));
        centreCatalogs.forEach((catalog) => (polygonsShown ? catalog.hide() : catalog.show()));
    }
    aladin.on('zoomChanged', (fov) => {
        currentFov = fov;
        showDetail(fov);
    });
    const highlight = A.graphicOverlay({
        color: HIGHLIGHT_COLOR,
        lineWidth: HIGHLIGHT_LINE_WIDTH,
        name: HIGHLIGHT_OVERLAY_NAME,
    });
    aladin.addOverlay(highlight);
    let highlightShapes: AladinShape[] = [];

    // Aladin hit-tests polygon strokes only, so hover and click ask which skycell contains the pointer.
    function skycellAt(ra: number | null, dec: number | null): string | null {
        if (ra === null || dec === null) return null;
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

    // Skycells never straddle RA 0/360 in the built index, so a plain mean of the corners is the centre.
    function centreOf(cell: Skycell): [number, number] {
        const n = cell.corners.length;
        return [
            cell.corners.reduce((a, c) => a + c[0], 0) / n,
            cell.corners.reduce((a, c) => a + c[1], 0) / n,
        ];
    }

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
            centreCatalogs.forEach((catalog) => catalog.removeAll());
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
                let catalog = centreCatalogs.get(color);
                if (!overlay || !catalog) {
                    overlay = A.graphicOverlay({
                        color,
                        lineWidth: OUTLINE_LINE_WIDTH,
                        name: `${OUTLINE_OVERLAY_PREFIX}-${color}`,
                    });
                    catalog = A.catalog({
                        name: `${CENTRE_CATALOG_PREFIX}-${color}`,
                        color,
                        sourceSize: CENTRE_SOURCE_SIZE,
                        shape: 'square',
                    });
                    outlineOverlays.set(color, overlay);
                    centreCatalogs.set(color, catalog);
                    aladin.addOverlay(overlay);
                    aladin.addCatalog(catalog);
                }
                overlay.addFootprints(
                    cells.map((cell) => shapeFor(cell, color, OUTLINE_LINE_WIDTH)),
                );
                catalog.addSources(cells.map((cell) => A.source(...centreOf(cell))));
            }
            showDetail(currentFov);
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
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
    return adapter;
}
