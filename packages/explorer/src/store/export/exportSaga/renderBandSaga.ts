import { call, put } from 'redux-saga/effects';
import type { LevelSource } from '../../../@types/levels/LevelSource';
import type { PixelBlock } from '../../../@types/mosaic/export/encoding/PixelBlock';
import type { FrozenExport } from '../../../@types/mosaic/export/job/FrozenExport';
import type { ExportRun } from '../../../@types/mosaic/export/job/ExportRun';
import type { RenderStage } from '../../../@types/mosaic/export/RenderStage';
import type { TileReader } from '../../../@types/mosaic/export/TileReader';
import type { RenderFrame } from '../../../@types/overlay/frame/RenderFrame';
import { frameViews } from '../../../utils/display/frame/frameViews';
import { renderWindow } from '../../../utils/display/frame/renderWindow';
import { CLIP_INSPECT_OFF } from '../../../utils/mosaic/histogram/histogram.constants';
import { bandTiles } from '../../../utils/mosaic/export/bandTiles';
import { STAGE_CHANNELS } from '../../../utils/mosaic/export/export.constants';
import { stageDisplay } from '../../../utils/mosaic/export/stageDisplay';
import { toPixelBlock } from '../../../utils/mosaic/export/toPixelBlock';
import { exportProgressed } from '../actions';
import { tileChunksSaga } from './tileChunksSaga';
import { blitTile } from './utils/blitTile';
import { stageFilters } from './utils/stageFilters';

/**
 * One stage of the band at row `y`, tile by tile, in `buffer` (reused, sized for the composite): each tile's render
 * window is computed once, so the chunks fetched are the chunks drawn. Progress is put per tile. Returns the band.
 */
export function* renderBandSaga(
    run: ExportRun,
    job: FrozenExport,
    source: LevelSource,
    reader: TileReader,
    stage: RenderStage,
    y: number,
    buffer: Uint16Array,
) {
    const { frame, level, tilePx } = job.plan;
    const display = stageDisplay(job.display, stage);
    const channels = STAGE_CHANNELS[stage.kind];
    const tiles = bandTiles(frame.size, y, tilePx);
    const [width] = frame.size;
    const rows = tiles[0].size[1];
    const band: PixelBlock = {
        width,
        height: rows,
        channels,
        data: buffer.subarray(0, width * rows * channels),
    };
    for (const tile of tiles) {
        const window = renderWindow(tile, frame, display);
        const views = frameViews(frame, window, display.localContrast);
        const filters = stageFilters(stage, job.filters);
        yield* tileChunksSaga(run, source, reader, job.scene, views, level, filters);
        const render: RenderFrame = {
            view: frame,
            window,
            display,
            opacity: 1,
            inspect: CLIP_INSPECT_OFF,
        };
        const rgba: Float32Array = yield call([reader, reader.read], job.scene, render, tile);
        blitTile(band, toPixelBlock(rgba, tile.size, channels), tile.origin[0]);
        run.done += 1;
        yield put(exportProgressed({ done: run.done }));
    }
    return band;
}
