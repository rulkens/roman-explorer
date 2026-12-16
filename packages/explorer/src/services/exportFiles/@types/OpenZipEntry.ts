import type { ZipEntry } from '../../../@types/mosaic/export/encoding/ZipEntry';

/**
 * A zip entry being written: `dataAt` is where its data starts in the download, `written` how far its in-order
 * writes have reached (its CRC covers up to there).
 */
export type OpenZipEntry = { entry: ZipEntry; dataAt: number; written: number };
