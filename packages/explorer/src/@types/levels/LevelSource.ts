import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * The float pyramid over HTTP: the dev server's `/levels` routes.
 * Every call waits out a build by polling, woken early when the progress stream says it settled:
 * a cold coadd builds behind its manifest, a level a partial pyramid lacks behind its chunk, and a
 * set being swapped in hides its chunks and edges for a moment.
 * Every call rejects on abort and on an error status, with the server's reason in the message.
 * `manifest` names how deep a cold build goes; a finer chunk asked for later builds the rest. `builtManifest` waits
 * until the coadd holds `level`, building down to it, where `manifest` answers a partial (preview) pyramid at once.
 * `chunk` fetches the values and the mask together and rejects if either fails or their sizes differ.
 * A chunk is two HTTP requests (values and mask), but takes one slot of a lane cap.
 */
export type LevelSource = {
    manifest(coadd: CoaddRef, coldBuildLevel: number, signal: AbortSignal): Promise<LevelManifest>;
    builtManifest(coadd: CoaddRef, level: number, signal: AbortSignal): Promise<LevelManifest>;
    chunk(coadd: CoaddRef, key: ChunkKey, signal: AbortSignal): Promise<F16Chunk>;
    edges(coadd: CoaddRef, signal: AbortSignal): Promise<LevelImage>;
};
