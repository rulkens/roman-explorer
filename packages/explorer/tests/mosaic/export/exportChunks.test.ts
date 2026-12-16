import { describe, expect, it } from 'vitest';
import { tanPixelToSky } from '@roman-explorer/data/geometry/tanPixelToSky';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { MosaicDisplay } from '../../../src/@types/mosaic/display/MosaicDisplay';
import type { OverlayScene } from '../../../src/@types/overlay/OverlayScene';
import type { OverlayView } from '../../../src/@types/overlay/OverlayView';
import type { FrameView } from '../../../src/@types/overlay/frame/FrameView';
import { fullWindow } from '../../../src/utils/display/frame/fullWindow';
import { renderWindow } from '../../../src/utils/display/frame/renderWindow';
import { chunkId } from '../../../src/utils/levels/chunkId';
import { skyToFramePx } from '../../../src/utils/sky/skyToFramePx';
import { viewBasis } from '../../../src/utils/sky/viewBasis';
import { exportChunks } from '../../../src/utils/mosaic/export/exportChunks';

// A 40 × 40 grid of 0.06° chunks at level 0, centred on `centre`.
const manifestAt = (centre: Vec2, name: string): LevelManifest =>
    ({
        coadd: { program: 1, fileSetName: name },
        corePx: 24000,
        chunkPx: 600,
        levels: 6,
        wcs: { crval: centre, crpix: [11999.5, 11999.5], cd: [-1e-4, 0, 0, 1e-4] },
    }) as unknown as LevelManifest;
const sceneOf = (centre: Vec2, filters: FilterId[]): OverlayScene => ({
    cells: [
        {
            name: 'cell',
            corners: [],
            coadds: filters.map((filter) => {
                const manifest = manifestAt(centre, filter);
                return { filter, ref: manifest.coadd, manifest };
            }),
        },
    ],
});
const viewOf = (centre: Vec2, rotationDeg = 0): OverlayView => ({
    centre,
    rotationDeg,
    fovDeg: 1.2,
    size: [1200, 800],
    dpr: 1,
});
const ids = (frameViews: FrameView[], scene: OverlayScene) =>
    exportChunks(scene, frameViews, 0, ['F158']).map(chunkId);

describe('exportChunks', () => {
    it('a filter stage wants only its filter’s chunks', () => {
        const view = viewOf([10, 20]);
        const keys = exportChunks(
            sceneOf([10, 20], ['F106', 'F158']),
            [{ view, window: fullWindow(view) }],
            0,
            ['F158'],
        );
        expect(keys.length).toBeGreaterThan(0);
        expect(new Set(keys.map((k) => k.fileSetName))).toEqual(new Set(['F158']));
    });

    it('a chunk two frame views both touch is listed once', () => {
        const scene = sceneOf([10, 20], ['F158']);
        const view = viewOf([10, 20]);
        // Two overlapping halves of the frame: the chunks under the overlap are touched by both.
        const left = { view, window: { origin: [0, 0] as Vec2, size: [700, 800] as Vec2 } };
        const right = { view, window: { origin: [500, 0] as Vec2, size: [700, 800] as Vec2 } };
        const both = ids([left, right], scene);
        const [l, r] = [ids([left], scene), ids([right], scene)];
        expect(l.some((id) => r.includes(id))).toBe(true);
        expect(new Set(both).size).toBe(both.length);
        expect(new Set(both)).toEqual(new Set([...l, ...r]));
    });

    it('tiles of a rotated, high-dec frame want every chunk the whole frame shows', () => {
        const scene = sceneOf([40, 60], ['F158']);
        const view = viewOf([40.05, 60.04], 25);
        const display = { chroma: { radius: 10, fade: 0 } } as unknown as MosaicDisplay;
        const tiles = [0, 1, 2].flatMap((col) =>
            [0, 1].map((row) => ({
                view,
                window: renderWindow(
                    { origin: [col * 400, row * 400], size: [400, 400] },
                    view,
                    display,
                ),
            })),
        );
        // What the whole frame shows, found forward and independently of visibleChunks' discs (the whole view's disc
        // also takes chunks past the frame's edges that no tile's tighter disc reaches): a chunk is in the frame when
        // one of an 11 × 11 grid of its level-0 pixels lands inside it.
        const { wcs } = scene.cells[0].coadds[0].manifest!;
        const m = viewBasis(view.centre, view.rotationDeg);
        const steps = Array.from({ length: 11 }, (_, i) => i * 60);
        const shown = Array.from({ length: 1600 }, (_, i) => [i % 40, Math.floor(i / 40)])
            .filter(([cx, cy]) =>
                steps.some((dx) =>
                    steps.some((dy) => {
                        const sky = tanPixelToSky(wcs, [cx * 600 + dx, cy * 600 + dy]);
                        const [x, y] = skyToFramePx(m, view, sky);
                        return x >= 0 && x <= 1200 && y >= 0 && y <= 800;
                    }),
                ),
            )
            .map(([cx, cy]) => `F158/0/${cx}_${cy}`);
        expect(shown.length).toBeGreaterThan(1);
        expect(shown.length).toBeLessThan(1600);
        const tiled = new Set(ids(tiles, scene));
        expect(shown.filter((id) => !tiled.has(id))).toEqual([]);
    });
});
