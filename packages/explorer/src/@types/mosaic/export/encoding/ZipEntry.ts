/**
 * One stored (uncompressed) file of a zip: `offset` is where its local header starts, `size` its bytes (stored, so
 * the same compressed and not), `crc` the CRC-32 of those bytes.
 */
export type ZipEntry = { name: string; size: number; crc: number; offset: number; modified: Date };
