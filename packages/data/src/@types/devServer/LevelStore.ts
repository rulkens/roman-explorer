import type { ChunkKey } from '../levels/ChunkKey';
import type { LevelChunk } from '../levels/LevelChunk';
import type { LevelImage } from '../levels/LevelImage';
import type { LevelManifest } from '../levels/LevelManifest';

/**
 * The on-disk cache of coadd float pyramids, one folder per file set.
 * `write` lands the manifest last: a manifest from `readManifest` means its chunks and edges exist.
 * `readManifest` gives null when there is none, or for one built with other `LEVEL_BUILD_FIELDS`
 * (version, sizes), which then rebuilds.
 * Reads return the RXL1 bytes as written; callers have validated `fileSetName` (it becomes a path).
 */
export type LevelStore = {
    readManifest(fileSetName: string): Promise<LevelManifest | null>;
    readChunk(key: ChunkKey): Promise<Uint8Array>;
    readEdges(fileSetName: string): Promise<Uint8Array>;
    write(manifest: LevelManifest, chunks: LevelChunk[], edges: LevelImage): Promise<void>;
};
