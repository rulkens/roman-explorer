import type { ExportFiles } from '../../@types/mosaic/export/files/ExportFiles';
import type { ExportTarget } from '../../@types/mosaic/export/files/ExportTarget';
import type { ExportPlace } from './@types/ExportPlace';
import { PICK_PLACE, PICKER_DISMISSED } from './exportFiles.constants';
import { errorNamed } from './utils/errorNamed';

// keepExistingData false: Chromium writes a swap file that `close` moves over the target and
// `abort` discards, so an aborted job never leaves a half-written file behind.
function targetAt(place: ExportPlace): ExportTarget {
    const streams = new Set<FileSystemWritableFileStream>();
    return {
        name: place.name,
        open: async (name, size) => {
            const handle = await place.file(name);
            const stream = await handle.createWritable({ keepExistingData: false });
            streams.add(stream);
            await stream.truncate(size);
            return {
                // The encoders' bytes never sit on a SharedArrayBuffer, which is all lib.dom refuses here.
                writeAt: (position, bytes) => {
                    const data = bytes as Uint8Array<ArrayBuffer>;
                    return stream.write({ type: 'write', position, data });
                },
                close: async () => {
                    await stream.close();
                    streams.delete(stream);
                },
            };
        },
        abort: async () => {
            // allSettled: a stream that fails to abort must not keep what the target created on disk.
            await Promise.allSettled([...streams].map((stream) => stream.abort()));
            streams.clear();
            await place.removeCreated();
        },
    };
}

/** File System Access: tiffSet picks a folder and writes into a new `<baseName>/` inside it; psb picks a file to save. */
export function createExportFiles(): ExportFiles {
    return {
        pick: async (format, baseName) => {
            try {
                return targetAt(await PICK_PLACE[format](baseName));
            } catch (error) {
                if (errorNamed(error, PICKER_DISMISSED)) return null;
                throw error;
            }
        },
    };
}
