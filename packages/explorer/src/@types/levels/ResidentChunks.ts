/**
 * The float chunks uploaded to the overlay, as `chunkId`s, least recently used first.
 * It outlives a stream run: the overlay keeps a chunk's texture while its coadd stays in the
 * scene, so a new run must count and evict it too.
 */
export type ResidentChunks = { ids: string[] };
