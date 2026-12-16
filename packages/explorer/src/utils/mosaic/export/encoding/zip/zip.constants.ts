/**
 * Stored zip64, per PKWARE's APPNOTE 6.3: every size and offset sits in a zip64 extra field (the 32-bit fields
 * hold 0xffffffff), so one layout serves a 4 kB archive and a 13 GB one. Little-endian throughout.
 */
export const ZIP_LOCAL_SIGNATURE = 0x04034b50;
export const ZIP_CENTRAL_SIGNATURE = 0x02014b50;
export const ZIP64_END_SIGNATURE = 0x06064b50;
export const ZIP64_LOCATOR_SIGNATURE = 0x07064b50;
export const ZIP_END_SIGNATURE = 0x06054b50;
/** 4.5: zip64. */
export const ZIP_VERSION = 45;
/** Bit 11: names are UTF-8. */
export const ZIP_UTF8_FLAG = 0x0800;
export const ZIP_STORED = 0;
export const ZIP64_EXTRA_ID = 0x0001;
/** The 32- and 16-bit fields that say "see the zip64 record". */
export const ZIP_FULL_U32 = 0xffffffff;
export const ZIP_FULL_U16 = 0xffff;
export const ZIP_LOCAL_HEADER_BYTES = 30;
export const ZIP_CENTRAL_HEADER_BYTES = 46;
/** Local: uncompressed and compressed size. Central: those and the local header's offset. */
export const ZIP64_LOCAL_EXTRA_BYTES = 20;
export const ZIP64_CENTRAL_EXTRA_BYTES = 28;
export const ZIP64_END_BYTES = 56;
export const ZIP64_LOCATOR_BYTES = 20;
export const ZIP_END_BYTES = 22;
/** The zip64 end record's size field counts the record past its first 12 bytes. */
export const ZIP64_END_REMAINING = ZIP64_END_BYTES - 12;
/** MS-DOS dates count years from 1980. */
export const DOS_EPOCH_YEAR = 1980;
/** The reflected CRC-32 polynomial zip uses. */
export const CRC32_POLYNOMIAL = 0xedb88320;
/** The CRC-32 lookup table, one entry per byte value. */
export const CRC32_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? CRC32_POLYNOMIAL ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});
/** Zero bytes fed to the CRC per step over a gap. */
export const CRC32_ZEROS = new Uint8Array(65536);
