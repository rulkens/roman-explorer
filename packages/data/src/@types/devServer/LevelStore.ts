import type { ChunkKey } from '../levels/ChunkKey';
import type { LevelChunk } from '../levels/LevelChunk';
import type { LevelImage } from '../levels/LevelImage';
import type { LevelManifest } from '../levels/LevelManifest';

/**
 * The on-disk level cache, one folder per file set. `write` lands the manifest last, so a
 * manifest from `readManifest` means every chunk and the edges exist; null means none, or one of
 * another version, and `write` first clears the folder. Reads return the stored gzip bytes (RXH1 chunks,
 * the RXL1 edges); callers have validated `fileSetName` (it becomes a path).
 */
export type LevelStore = {
    readManifest(fileSetName: string): Promise<LevelManifest | null>;
    readChunk(key: ChunkKey): Promise<Uint8Array>;
    readEdges(fileSetName: string): Promise<Uint8Array>;
    write(manifest: LevelManifest, chunks: LevelChunk[], edges: LevelImage): Promise<void>;
};
