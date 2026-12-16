import { call } from 'redux-saga/effects';
import type { FileWrite } from '../../../@types/mosaic/export/encoding/FileWrite';
import type { FileSink } from '../../../@types/mosaic/export/files/FileSink';

/** Writes a band's placements to their sinks, one after another: they view the band buffer the next stage refills. */
export function* writeBandSaga(sinks: Record<string, FileSink>, writes: FileWrite[]) {
    for (const { file, offset, bytes } of writes) {
        const sink = sinks[file];
        yield call([sink, sink.writeAt], offset, bytes);
    }
}
