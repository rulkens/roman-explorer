import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * The float pyramid over HTTP: the dev server's `/levels` routes.
 * `manifest` waits out a build by polling, woken early when the progress stream says it settled.
 * Every call rejects on abort and on an error status, with the server's reason in the message.
 */
export type LevelSource = {
    manifest(coadd: CoaddRef, signal: AbortSignal): Promise<LevelManifest>;
    chunk(coadd: CoaddRef, key: ChunkKey, signal: AbortSignal): Promise<F16Chunk>;
    edges(coadd: CoaddRef, signal: AbortSignal): Promise<LevelImage>;
};
