/**
 * One TIFF's fixed bytes and where its pixels go.
 * `header` runs from byte 0 to `dataStart`: header, IFD, out-of-line values, any pad byte.
 * `dataStart` is where row 0 starts; rows follow top to bottom, uncompressed.
 * `fileSize` is the whole file in bytes.
 */
export type TiffLayout = { header: Uint8Array; dataStart: number; fileSize: number };
