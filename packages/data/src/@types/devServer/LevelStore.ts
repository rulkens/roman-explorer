import type { ChunkKey } from '../levels/ChunkKey';
import type { LevelChunk } from '../levels/LevelChunk';
import type { LevelImage } from '../levels/LevelImage';
import type { LevelManifest } from '../levels/LevelManifest';

/**
 * The on-disk cache of coadd float pyramids, one folder per file set. A set may be partial (a preview's
 * coarse levels only): a manifest means the edges and some levels exist, and `hasLevel` says which.
 * `write` swaps a complete folder in. `readManifest` gives null when there is none, or for one built with
 * other `LEVEL_BUILD_FIELDS` (version, sizes, gain table), whose folder the next `write` replaces whole.
 * A manifest written without `visits` reads as built from its own coadd alone.
 * A write keeps the current set already there only when that set holds the write's finest chunk level and was
 * built from the same visits (in any order): a full write replaces a partial set, a partial write over a full
 * set from the same visits is discarded, and a write from other visits always replaces.
 * `write` stores each chunk's mask beside it.
 * Reads return the stored gzip bytes (RXH1 chunks, RXM1 masks, the RXL1 edges).
 * Callers have validated `fileSetName`: it becomes a path.
 */
export type LevelStore = {
    readManifest(fileSetName: string): Promise<LevelManifest | null>;
    readChunk(key: ChunkKey): Promise<Uint8Array>;
    readMask(key: ChunkKey): Promise<Uint8Array>;
    readEdges(fileSetName: string): Promise<Uint8Array>;
    /** A current manifest, and its `L<level>` folder exists. */
    hasLevel(fileSetName: string, level: number): Promise<boolean>;
    /** Every coadd whose current set holds `level`: folders matching FILE_SET_PATTERN, so temp and retired ones never count. */
    coaddsWithLevel(level: number): Promise<Set<string>>;
    write(manifest: LevelManifest, chunks: LevelChunk[], edges: LevelImage): Promise<void>;
};
