import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { LevelChunk } from '@roman-explorer/data/@types/levels/LevelChunk';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * The float pyramid over HTTP: the dev server's `/levels` routes.
 * `manifest` waits out a build by polling.
 * Every call rejects on abort and on an error status, with the server's reason in the message.
 */
export type LevelSource = {
    manifest(coadd: CoaddRef, signal: AbortSignal): Promise<LevelManifest>;
    chunk(coadd: CoaddRef, key: ChunkKey, signal: AbortSignal): Promise<LevelChunk>;
    edges(coadd: CoaddRef, signal: AbortSignal): Promise<LevelImage>;
};
