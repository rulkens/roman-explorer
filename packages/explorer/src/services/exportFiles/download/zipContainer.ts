import type { ZipEntry } from '../../../@types/mosaic/export/encoding/ZipEntry';
import { crc32 } from '../../../utils/mosaic/export/encoding/zip/crc32';
import { crc32Zeros } from '../../../utils/mosaic/export/encoding/zip/crc32Zeros';
import { zipDirectory } from '../../../utils/mosaic/export/encoding/zip/zipDirectory';
import { zipLocalHeader } from '../../../utils/mosaic/export/encoding/zip/zipLocalHeader';
import type { DownloadContainer } from '../@types/DownloadContainer';
import type { DownloadFile } from '../@types/DownloadFile';
import type { OpenZipEntry } from '../@types/OpenZipEntry';

/**
 * A stored zip streamed in place: each file opened gets its local header's room and then its data, in open order.
 * An entry's CRC runs as its bytes arrive, so its writes must come in offset order (a gap counts as zeros, as the
 * file reads it); `finish` writes every local header with its CRC, then the directory.
 */
export function zipContainer({ write }: DownloadFile, modified: Date): DownloadContainer {
    const files: OpenZipEntry[] = [];
    let end = 0;
    return {
        async open(name, size) {
            const entry: ZipEntry = { name, size, crc: 0, offset: end, modified };
            const file = { entry, dataAt: end + zipLocalHeader(entry).length, written: 0 };
            files.push(file);
            end = file.dataAt + size;
            return {
                async writeAt(offset, bytes) {
                    if (offset < file.written)
                        throw new Error(
                            `${name}: zip data is written in order, ${offset} < ${file.written}`,
                        );
                    entry.crc = crc32(bytes, crc32Zeros(offset - file.written, entry.crc));
                    file.written = offset + bytes.length;
                    await write(file.dataAt + offset, bytes);
                },
            };
        },
        async finish() {
            for (const { entry, written } of files) {
                entry.crc = crc32Zeros(entry.size - written, entry.crc);
                await write(entry.offset, zipLocalHeader(entry));
            }
            await write(
                end,
                zipDirectory(
                    files.map(({ entry }) => entry),
                    end,
                ),
            );
        },
    };
}
