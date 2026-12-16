import type { ZipEntry } from '../../../../../@types/mosaic/export/encoding/ZipEntry';
import { dosDateTime } from './dosDateTime';
import {
    ZIP64_EXTRA_ID,
    ZIP64_LOCAL_EXTRA_BYTES,
    ZIP_FULL_U32,
    ZIP_LOCAL_HEADER_BYTES,
    ZIP_LOCAL_SIGNATURE,
    ZIP_STORED,
    ZIP_UTF8_FLAG,
    ZIP_VERSION,
} from './zip.constants';

/** The local file header of a stored entry, its sizes in a zip64 extra field; its data follows it directly. */
export function zipLocalHeader({ name, size, crc, modified }: ZipEntry): Uint8Array {
    const nameBytes = new TextEncoder().encode(name);
    const bytes = new Uint8Array(
        ZIP_LOCAL_HEADER_BYTES + nameBytes.length + ZIP64_LOCAL_EXTRA_BYTES,
    );
    const view = new DataView(bytes.buffer);
    view.setUint32(0, ZIP_LOCAL_SIGNATURE, true);
    view.setUint16(4, ZIP_VERSION, true);
    view.setUint16(6, ZIP_UTF8_FLAG, true);
    view.setUint16(8, ZIP_STORED, true);
    view.setUint32(10, dosDateTime(modified), true);
    view.setUint32(14, crc, true);
    view.setUint32(18, ZIP_FULL_U32, true);
    view.setUint32(22, ZIP_FULL_U32, true);
    view.setUint16(26, nameBytes.length, true);
    view.setUint16(28, ZIP64_LOCAL_EXTRA_BYTES, true);
    bytes.set(nameBytes, ZIP_LOCAL_HEADER_BYTES);
    const extra = ZIP_LOCAL_HEADER_BYTES + nameBytes.length;
    view.setUint16(extra, ZIP64_EXTRA_ID, true);
    view.setUint16(extra + 2, ZIP64_LOCAL_EXTRA_BYTES - 4, true);
    view.setBigUint64(extra + 4, BigInt(size), true);
    view.setBigUint64(extra + 12, BigInt(size), true);
    return bytes;
}
