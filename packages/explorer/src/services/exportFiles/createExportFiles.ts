import type { ExportFormat } from '../../@types/mosaic/export/ExportFormat';
import type { ExportDelivery } from '../../@types/mosaic/export/files/ExportDelivery';
import type { ExportFiles } from '../../@types/mosaic/export/files/ExportFiles';
import type { ExportTarget } from '../../@types/mosaic/export/files/ExportTarget';
import type { ExportPlace } from './@types/ExportPlace';
import { clearedExportsFolder } from './download/clearedExportsFolder';
import { downloadTarget } from './download/downloadTarget';
import { handOver } from './download/handOver';
import { PICK_PLACE, PICKER_DISMISSED, PICKER_NAME } from './exportFiles.constants';
import { errorNamed } from './utils/errorNamed';

// keepExistingData false: Chromium writes a swap file that `close` moves over the target and
// `abort` discards, so an aborted job never leaves a half-written file behind.
function targetAt(place: ExportPlace): ExportTarget {
    const streams = new Map<string, FileSystemWritableFileStream>();
    return {
        name: place.name,
        delivery: 'picked',
        open: async (name, size) => {
            const handle = await place.file(name);
            const stream = await handle.createWritable({ keepExistingData: false });
            streams.set(name, stream);
            await stream.truncate(size);
            // The encoders' bytes never sit on a SharedArrayBuffer, which is all lib.dom refuses here.
            return {
                writeAt: (position, bytes) => {
                    const data = bytes as Uint8Array<ArrayBuffer>;
                    return stream.write({ type: 'write', position, data });
                },
            };
        },
        finish: async () => {
            for (const stream of streams.values()) await stream.close();
            const names = [...streams.keys()];
            streams.clear();
            return names;
        },
        abort: async () => {
            // allSettled: a stream that fails to abort must not keep what the target created on disk.
            await Promise.allSettled([...streams.values()].map((stream) => stream.abort()));
            streams.clear();
            await place.removeCreated();
        },
    };
}

/**
 * File System Access where the browser has the format's picker: tiffSet picks a folder and writes into a new
 * `<baseName>/` inside it, psb picks a file to save. Elsewhere (Brave by default, Firefox, Safari) the export is
 * written to the origin's private file system and handed over as a download, the TIFF set as one stored zip.
 */
export function createExportFiles(): ExportFiles {
    // The last download's object URL: revoked, with its copy, when the next export picks.
    let handedOver: string | null = null;
    // Detected once: the format's label and the target `pick` returns read this one answer.
    const deliveries = Object.fromEntries(
        Object.entries(PICKER_NAME).map(([format, picker]) => [
            format,
            picker in globalThis ? 'picked' : 'download',
        ]),
    ) as Record<ExportFormat, ExportDelivery>;
    return {
        deliveries,
        pick: async (format, baseName) => {
            if (deliveries[format] === 'download') {
                if (handedOver) URL.revokeObjectURL(handedOver);
                handedOver = null;
                return downloadTarget(
                    format,
                    baseName,
                    await clearedExportsFolder(),
                    (file, name) => {
                        handedOver = handOver(file, name);
                    },
                );
            }
            try {
                return targetAt(await PICK_PLACE[format](baseName));
            } catch (error) {
                if (errorNamed(error, PICKER_DISMISSED)) return null;
                throw error;
            }
        },
    };
}
