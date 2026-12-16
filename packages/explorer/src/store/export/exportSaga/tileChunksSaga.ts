import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import { call } from 'redux-saga/effects';
import type { LevelSource } from '../../../@types/levels/LevelSource';
import type { ExportRun } from '../../../@types/mosaic/export/job/ExportRun';
import type { TileReader } from '../../../@types/mosaic/export/TileReader';
import type { FrameView } from '../../../@types/overlay/frame/FrameView';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';
import { chunkId } from '../../../utils/levels/chunkId';
import { chunkKeyOf } from '../../../utils/levels/chunkKeyOf';
import { exportChunks } from '../../../utils/mosaic/export/exportChunks';
import { touchResident } from '../../mosaic/mosaicSaga/utils/touchResident';
import { EXPORT_FETCH_LANES, EXPORT_RESIDENT_CHUNK_LIMIT } from '../exportSaga.constants';
import { inLanesSaga } from './inLanesSaga';

/**
 * Puts on the reader every chunk of `level` the tile's frame views draw for `filters`, fetching those not resident.
 * Each arrival is uploaded, then the least recently used past the limit are evicted, never one this tile draws.
 * A chunk the source cannot deliver throws its reason: drawing without it would leave a hole.
 */
export function* tileChunksSaga(
    run: ExportRun,
    source: LevelSource,
    reader: TileReader,
    scene: OverlayScene,
    views: FrameView[],
    level: number,
    filters: FilterId[],
) {
    const keys = exportChunks(scene, views, level, filters);
    const keep = new Set(keys.map(chunkId));
    const refs = new Map(
        scene.cells.flatMap(({ coadds }) => coadds).map(({ ref }) => [ref.fileSetName, ref]),
    );
    const resident = new Set(run.resident);
    // Marks the chunk most recently used and evicts past the limit, for a hit as for an arrival.
    function* touchSaga(key: ChunkKey) {
        const touched = touchResident(
            run.resident,
            chunkId(key),
            EXPORT_RESIDENT_CHUNK_LIMIT,
            keep,
        );
        run.resident = touched.resident;
        if (touched.evicted.length > 0)
            yield call([reader, reader.evict], touched.evicted.map(chunkKeyOf));
    }
    function* fetchChunkSaga(key: ChunkKey) {
        const chunk: F16Chunk = yield call(
            [source, source.chunk],
            refs.get(key.fileSetName)!,
            key,
            run.controller.signal,
        );
        yield call([reader, reader.uploadLevel], chunk);
        yield* touchSaga(key);
    }
    const hits = keys.filter((key) => resident.has(chunkId(key)));
    const missing = keys.filter((key) => !resident.has(chunkId(key)));
    for (const key of hits) yield* touchSaga(key);
    yield* inLanesSaga(missing, EXPORT_FETCH_LANES, fetchChunkSaga);
}
