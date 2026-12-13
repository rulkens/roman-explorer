import type { ChunkKey } from '../levels/ChunkKey';
import type { LevelChunk } from '../levels/LevelChunk';
import type { LevelImage } from '../levels/LevelImage';
import type { LevelManifest } from '../levels/LevelManifest';

/**
 * The on-disk level cache, one folder per file set. `write` lands the manifest last, so
 * `hasManifest` true means every chunk and the edges exist, built with today's
 * `LEVEL_BUILD_FIELDS`; an older build reads as absent. Reads return the RXL1 bytes as
 * written; callers have validated `fileSetName` (it becomes a path).
 */
export type LevelStore = {
    hasManifest(fileSetName: string): Promise<boolean>;
    readManifest(fileSetName: string): Promise<LevelManifest>;
    readChunk(key: ChunkKey): Promise<Uint8Array>;
    readEdges(fileSetName: string): Promise<Uint8Array>;
    write(manifest: LevelManifest, chunks: LevelChunk[], edges: LevelImage): Promise<void>;
};
