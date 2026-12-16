import type { ZipEntry } from '../../../../../@types/mosaic/export/encoding/ZipEntry';
import { dosDateTime } from './dosDateTime';
import {
    ZIP64_CENTRAL_EXTRA_BYTES,
    ZIP64_END_BYTES,
    ZIP64_END_REMAINING,
    ZIP64_END_SIGNATURE,
    ZIP64_EXTRA_ID,
    ZIP64_LOCATOR_BYTES,
    ZIP64_LOCATOR_SIGNATURE,
    ZIP_CENTRAL_HEADER_BYTES,
    ZIP_CENTRAL_SIGNATURE,
    ZIP_END_BYTES,
    ZIP_END_SIGNATURE,
    ZIP_FULL_U16,
    ZIP_FULL_U32,
    ZIP_STORED,
    ZIP_UTF8_FLAG,
    ZIP_VERSION,
} from './zip.constants';

/**
 * Everything after the last entry's data, written at `at`: one central header per entry, then the zip64 end record,
 * its locator and the classic end record (its counts and offsets at their "see zip64" values).
 */
export function zipDirectory(entries: ZipEntry[], at: number): Uint8Array {
    const names = entries.map(({ name }) => new TextEncoder().encode(name));
    const central = names.reduce(
        (sum, name) => sum + ZIP_CENTRAL_HEADER_BYTES + name.length + ZIP64_CENTRAL_EXTRA_BYTES,
        0,
    );
    const bytes = new Uint8Array(central + ZIP64_END_BYTES + ZIP64_LOCATOR_BYTES + ZIP_END_BYTES);
    const view = new DataView(bytes.buffer);
    let p = 0;
    entries.forEach(({ size, crc, offset, modified }, i) => {
        view.setUint32(p, ZIP_CENTRAL_SIGNATURE, true);
        view.setUint16(p + 4, ZIP_VERSION, true);
        view.setUint16(p + 6, ZIP_VERSION, true);
        view.setUint16(p + 8, ZIP_UTF8_FLAG, true);
        view.setUint16(p + 10, ZIP_STORED, true);
        view.setUint32(p + 12, dosDateTime(modified), true);
        view.setUint32(p + 16, crc, true);
        view.setUint32(p + 20, ZIP_FULL_U32, true);
        view.setUint32(p + 24, ZIP_FULL_U32, true);
        view.setUint16(p + 28, names[i].length, true);
        view.setUint16(p + 30, ZIP64_CENTRAL_EXTRA_BYTES, true);
        // Comment length, disk, internal and external attributes stay 0.
        view.setUint32(p + 42, ZIP_FULL_U32, true);
        bytes.set(names[i], p + ZIP_CENTRAL_HEADER_BYTES);
        const extra = p + ZIP_CENTRAL_HEADER_BYTES + names[i].length;
        view.setUint16(extra, ZIP64_EXTRA_ID, true);
        view.setUint16(extra + 2, ZIP64_CENTRAL_EXTRA_BYTES - 4, true);
        view.setBigUint64(extra + 4, BigInt(size), true);
        view.setBigUint64(extra + 12, BigInt(size), true);
        view.setBigUint64(extra + 20, BigInt(offset), true);
        p = extra + ZIP64_CENTRAL_EXTRA_BYTES;
    });
    const end64 = at + central;
    view.setUint32(p, ZIP64_END_SIGNATURE, true);
    view.setBigUint64(p + 4, BigInt(ZIP64_END_REMAINING), true);
    view.setUint16(p + 12, ZIP_VERSION, true);
    view.setUint16(p + 14, ZIP_VERSION, true);
    view.setBigUint64(p + 24, BigInt(entries.length), true);
    view.setBigUint64(p + 32, BigInt(entries.length), true);
    view.setBigUint64(p + 40, BigInt(central), true);
    view.setBigUint64(p + 48, BigInt(at), true);
    p += ZIP64_END_BYTES;
    view.setUint32(p, ZIP64_LOCATOR_SIGNATURE, true);
    view.setBigUint64(p + 8, BigInt(end64), true);
    view.setUint32(p + 16, 1, true); // one disk
    p += ZIP64_LOCATOR_BYTES;
    view.setUint32(p, ZIP_END_SIGNATURE, true);
    view.setUint16(p + 8, ZIP_FULL_U16, true);
    view.setUint16(p + 10, ZIP_FULL_U16, true);
    view.setUint32(p + 12, ZIP_FULL_U32, true);
    view.setUint32(p + 16, ZIP_FULL_U32, true);
    return bytes;
}
