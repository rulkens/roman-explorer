import type { ExportFormat } from '../../../@types/mosaic/export/ExportFormat';
import type { ExportTarget } from '../../../@types/mosaic/export/files/ExportTarget';
import { DOWNLOAD_AS } from './download.constants';

/**
 * Writes the export into one file of the private `folder` (a TIFF set as a stored zip), then hands it over as a
 * download. The bytes never sit in memory whole: they stream to disk band by band, as on the picked path.
 */
export async function downloadTarget(
    format: ExportFormat,
    baseName: string,
    folder: FileSystemDirectoryHandle,
    handOver: (file: File, name: string) => void,
): Promise<ExportTarget> {
    const { extension, container } = DOWNLOAD_AS[format];
    const name = `${baseName}${extension}`;
    const handle = await folder.getFileHandle(name, { create: true });
    const stream = await handle.createWritable({ keepExistingData: false });
    // The encoders' bytes never sit on a SharedArrayBuffer, which is all lib.dom refuses here.
    const files = container(
        {
            write: (position, bytes) =>
                stream.write({ type: 'write', position, data: bytes as Uint8Array<ArrayBuffer> }),
            truncate: (size) => stream.truncate(size),
        },
        new Date(),
    );
    return {
        name,
        delivery: 'download',
        // The files sit under `<baseName>/`, as in a picked folder.
        open: (file, size) => files.open(`${baseName}/${file}`, size),
        async finish() {
            await files.finish();
            await stream.close();
            handOver(await handle.getFile(), name);
            return [name];
        },
        async abort() {
            await Promise.allSettled([stream.abort()]);
            await folder.removeEntry(name).catch(() => {}); // already gone
        },
    };
}
