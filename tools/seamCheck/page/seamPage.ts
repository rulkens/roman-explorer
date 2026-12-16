/** Runs in the app page, imported through Vite by seamCheck.ts, so it shares the running app's store and saga
 * context: it selects the block, says when a view is fully drawn, and measures the overlay's drawn frame along
 * the block's lines. Module state carries the block between the launcher's calls.
 */
import type { ChannelStep } from '../@types/ChannelStep';
import type { SeamMode } from '../@types/SeamMode';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { drawableLevel } from '../../../packages/explorer/src/services/mosaicOverlay/utils/drawableLevel';
import { viewBasis } from '../../../packages/explorer/src/utils/sky/viewBasis';
import { skyToFramePx } from '../../../packages/explorer/src/utils/sky/skyToFramePx';
import {
    mixChanged,
    processingRecipeChosen,
    stepEnabled,
    stepPatched,
} from '../../../packages/explorer/src/store/processingRecipe/actions';
import { mosaicOpacityChanged } from '../../../packages/explorer/src/store/layers/actions';
import { selectMix } from '../../../packages/explorer/src/store/processingRecipe/selectors/selectMix';
import { selectionChanged } from '../../../packages/explorer/src/store/selection/actions';
import { skycellCache, store } from '../../../packages/explorer/src/store/store';
import { devicePx } from '../../../packages/explorer/src/utils/display/frame/devicePx';
import { chunkId } from '../../../packages/explorer/src/utils/levels/chunkId';
import { poolStats } from '../../../packages/explorer/src/utils/levels/poolStats';
import { targetLevel } from '../../../packages/explorer/src/utils/levels/targetLevel';
import { visibleChunks } from '../../../packages/explorer/src/utils/levels/visibleChunks';
import type { DrawnState } from '../@types/DrawnState';
import type { SeamField } from '../@types/SeamField';
import type { SeamGeometry } from '../@types/SeamGeometry';
import type { SeamLine } from '../@types/SeamLine';
import type { SeamRow } from '../@types/SeamRow';
import {
    CACHE_POLL_MS,
    CACHE_TIMEOUT_MS,
    CHUNK_URL,
    GEOMETRY_FILTER,
    GEOMETRY_MIN_SHARE,
    MIN_LINE_PX,
    REGION_RADIUS_DEG,
    SEAM_OPACITY,
    SEAM_SEGMENTS,
    SEAM_STEP_MAX_SIGMA,
} from '../seamCheck.constants';
import { appContext } from './appContext';
import { cellName } from './geometry/cellName';
import { channelSteps } from './stats/channelSteps';
import { channelValues } from './stats/channelValues';
import { chunkBorders } from './geometry/chunkBorders';
import { describeSteps } from './stats/describeSteps';
import { segmentSteps } from './stats/segmentSteps';
import { discPixels } from './stats/discPixels';
import { linePixels } from './geometry/linePixels';
import { readOverlay } from './readOverlay';
import { seamGeometry } from './geometry/seamGeometry';

let manifests: LevelManifest[] = [];
let geometry: SeamGeometry;
/** Per zoom, per region, per channel: the region's drawn values, for the level-switch comparison. */
const regionValues: Record<string, number[][][]> = {};

// An opacity write that changes nothing: layersSaga calls setOpacity, which marks the overlay dirty.
const redraw = () => store.dispatch(mosaicOpacityChanged(SEAM_OPACITY));
const readView = () => appContext('skyAdapter').overlayHost.readView();
// wantedChunks' rule: one level for the whole view, the finest any coadd needs.
const drawnLevel = (view = readView()) => Math.min(...manifests.map((m) => targetLevel(m, view)));

export async function seamSetup({ cells, filters, preset }: SeamField): Promise<string> {
    // The view's skycells reach the cache after the app settles; the selection resolves against it.
    for (let waited = 0; waited < CACHE_TIMEOUT_MS; waited += CACHE_POLL_MS) {
        if (cells.every((name) => skycellCache.byName.get(name))) break;
        await new Promise((resolve) => setTimeout(resolve, CACHE_POLL_MS));
    }
    const coadds = cells.flatMap((name) => {
        const cell = skycellCache.byName.get(name);
        if (!cell)
            throw new Error(`${name} is not in the skycell cache: is the view on the block?`);
        return filters.map((filter) => {
            const entry = cell.filters.find((f) => f.filter === filter);
            if (!entry) throw new Error(`${name} lacks ${filter}: the block must be fully covered`);
            return { program: entry.program, fileSetName: entry.fileSetName };
        });
    });
    store.dispatch(processingRecipeChosen(preset));
    redraw();
    // The field's filters, coloured as the preset's own mix colours them (a null mix colours none).
    const mix = selectMix(store.getState()) ?? filters.map((filter) => ({ filter }));
    store.dispatch(mixChanged(mix.filter((layer) => filters.includes(layer.filter))));
    store.dispatch(selectionChanged({ kind: 'skycells', names: cells }));
    const source = appContext('levelSource');
    if (!source) throw new Error('no level source: the check needs the dev server');
    const signal = new AbortController().signal;
    manifests = await Promise.all(coadds.map((coadd) => source.manifest(coadd, 0, signal)));
    geometry = seamGeometry(manifests.filter((m) => m.filter === GEOMETRY_FILTER));
    return `${manifests.length} coadds (${cells.join(', ')} x ${filters.join(', ')}) under ${preset}, ${geometry.boundaries.length} shared boundaries`;
}

export function seamGoto(fovDeg: number): void {
    appContext('skyAdapter').setView({ center: geometry.corner, fovDeg, rotationDeg: 0 });
}

export function seamMode({ soften, fade, contrast, balance, chroma, gradient }: SeamMode): void {
    store.dispatch(stepPatched({ kind: 'stretch', patch: { soften } }));
    store.dispatch(stepEnabled({ kind: 'fade', on: fade !== null }));
    if (fade !== null) store.dispatch(stepPatched({ kind: 'fade', patch: { k: fade } }));
    store.dispatch(stepEnabled({ kind: 'localContrast', on: contrast !== null }));
    if (contrast !== null) store.dispatch(stepPatched({ kind: 'localContrast', patch: contrast }));
    store.dispatch(stepEnabled({ kind: 'balance', on: balance }));
    store.dispatch(stepEnabled({ kind: 'gradient', on: gradient }));
    store.dispatch(stepEnabled({ kind: 'chroma', on: chroma !== null }));
    if (chroma !== null) store.dispatch(stepPatched({ kind: 'chroma', patch: chroma }));
}

export function seamBackground(on: boolean): void {
    store.dispatch(stepEnabled({ kind: 'background', on }));
}

/** Drawn: the stream is ready, every coadd is measured and draws the view's one target level, all its visible
 * chunks fetched (resource timing; the overlay has no residency API, and wanted chunks are never evicted). */
export function seamDrawn(): DrawnState {
    // A Vite full reload (an edit elsewhere in the tree) empties this module's state; fail now, not at the timeout.
    if (manifests.length === 0) throw new Error('the page reloaded since seamSetup: rerun');
    const { mosaic } = store.getState();
    const view = readView();
    const fetched = new Set(
        performance.getEntriesByType('resource').flatMap((e) => e.name.match(CHUNK_URL)?.[1] ?? []),
    );
    const target = drawnLevel(view);
    const levels = Object.fromEntries(
        manifests.map((m) => {
            const visible = Array.from({ length: m.levels }, (_, l) => visibleChunks(m, view, l));
            const level = drawableLevel(visible, (key) => fetched.has(chunkId(key)));
            return [m.coadd.fileSetName, level ?? -1];
        }),
    );
    const names = manifests.map((m) => m.coadd.fileSetName);
    // The plan is exactly these coadds, so its pools are these manifests pooled, count for count.
    const expected = Object.entries(poolStats(manifests).stats);
    const pooled = expected.filter(([filter, { counts }]) =>
        mosaic.stats[filter]?.counts.every((count, bin) => count === counts[bin]),
    ).length;
    const offsets = names.filter((n) => n in mosaic.offsets).length;
    const atTarget = Object.values(levels).filter((l) => l === target).length;
    const drawn =
        mosaic.status === 'ready' &&
        atTarget === names.length &&
        pooled === expected.length &&
        offsets === names.length;
    const detail = `status ${mosaic.status}, target L${target}, ${atTarget}/${names.length} drawn there, pooled ${pooled}/${expected.length} filters, offsets ${offsets}`;
    return { drawn, detail, levels };
}

export function drawnOffsets(): Record<string, number> {
    return store.getState().mosaic.offsets;
}

/** CSS px of the middle on-screen sample of each shared boundary (null off screen), for the 1:1 crops. */
export function seamMidpoints(): (Vec2 | null)[] {
    const view = readView();
    const m = viewBasis(view.centre, view.rotationDeg);
    const [width, height] = devicePx(view);
    return geometry.boundaries.map((line) => {
        const { mid } = linePixels(line, (sky) => skyToFramePx(m, view, sky), width, height);
        return mid === null ? null : [(mid % width) / view.dpr, Math.floor(mid / width) / view.dpr];
    });
}

/** Every measurement of one zoom; with the background step off only the boundary steps, reported, not required. */
export async function seamMeasure(zoom: string, background: boolean): Promise<SeamRow[]> {
    const { width, height, data } = await readOverlay(redraw);
    const view = readView();
    const m = viewBasis(view.centre, view.rotationDeg);
    const project = (sky: Vec2) => skyToFramePx(m, view, sky);
    const pixelsOf = (line: SeamLine) => linePixels(line, project, width, height);
    const level = drawnLevel(view);
    const stepRow = (kind: string, line: SeamLine, required: boolean): SeamRow => {
        const { a, b } = pixelsOf(line);
        const segments = segmentSteps(data, a, b, SEAM_SEGMENTS);
        const name = `${kind} ${zoom} L${level} bg-${background ? 'on' : 'off'} ${line.name}`;
        // No stretch drawn on both sides measures nothing: a required row fails rather than pass vacuously.
        if (segments.length === 0)
            return {
                name,
                pass: !required,
                detail: `nothing drawn on both sides (${a.length}|${b.length} px)`,
                ratio: null,
            };
        const worstRatio = (steps: ChannelStep[]) => Math.max(...steps.map((s) => s.ratio));
        const steps = segments.reduce((w, s) => (worstRatio(s) > worstRatio(w) ? s : w));
        const pass = segments.every((seg) =>
            seg.every((s) => s.step <= SEAM_STEP_MAX_SIGMA * s.sigma),
        );
        return {
            name,
            pass: pass || !required,
            detail: `${describeSteps(steps)} worst of ${segments.length}  (${a.length}|${b.length} px)${required ? '' : pass ? '  no step' : '  step shown'}`,
            ratio: required ? worstRatio(steps) : null,
        };
    };
    const rows = geometry.boundaries.map((line) => stepRow('seam', line, background));
    if (!background) return rows;

    const chunkLines = geometry.cells
        .flatMap((cell) => chunkBorders(cell, level))
        .filter((line) => pixelsOf(line).on.length >= 3 * MIN_LINE_PX);
    for (const line of [...geometry.boundaries, ...chunkLines]) {
        const { on } = pixelsOf(line);
        const holes = on.filter((i) => data[4 * i + 3] === 0).length;
        rows.push({
            name: `crack ${zoom} L${level} ${line.name}`,
            pass: holes === 0 && on.length > 0,
            detail: `${holes} of ${on.length} px on the line +-1 px transparent`,
            ratio: null,
        });
    }
    const outer = geometry.outer.map(pixelsOf);
    const inside = outer.flatMap((p) => p.a.map((s) => s.pixel));
    const outside = outer.flatMap((p) => p.b.map((s) => s.pixel));
    const drawnInside = inside.filter((i) => data[4 * i + 3] > 0).length / inside.length;
    const clearOutside = outside.filter((i) => data[4 * i + 3] === 0).length / outside.length;
    // At the fine zoom the outer edges are off screen; the coarse zoom checks the projection.
    if (inside.length > 0)
        rows.push({
            name: `geometry ${zoom} L${level} outer edges`,
            pass: drawnInside >= GEOMETRY_MIN_SHARE && clearOutside >= GEOMETRY_MIN_SHARE,
            detail: `inside drawn ${(100 * drawnInside).toFixed(1)}%, outside transparent ${(100 * clearOutside).toFixed(1)}% (${inside.length}|${outside.length} px)`,
            ratio: null,
        });
    rows.push(...chunkLines.map((line) => stepRow('chunk', line, true)));

    const radius = (REGION_RADIUS_DEG * width) / view.fovDeg;
    regionValues[zoom] = geometry.regions.map((sky) =>
        channelValues(data, discPixels(project(sky), radius, width, height)),
    );
    return rows;
}

/** The fine zoom's regions against the same regions drawn one level coarser. */
export function seamLevelSwitch(fine: string, coarser: string): SeamRow[] {
    const level = drawnLevel();
    return regionValues[fine].map((values, i) => {
        const steps = channelSteps(values, regionValues[coarser][i]);
        return {
            name: `switch ${fine}->${coarser} L${level} ${cellName(geometry.cells[i].coadd.fileSetName)}`,
            pass: steps.every((s) => s.step <= SEAM_STEP_MAX_SIGMA * s.sigma),
            detail: `${describeSteps(steps)}  (${values[0].length}|${regionValues[coarser][i][0].length} px)`,
            ratio: Math.max(...steps.map((s) => s.ratio)),
        };
    });
}
