/**
 * One span of bytes to fetch from a remote file, as `splitByteRange` cuts a download into parts.
 * `endInclusive` is the last byte, as in an HTTP `Range: bytes=start-end` header.
 */
export type ByteRange = { start: number; endInclusive: number };
