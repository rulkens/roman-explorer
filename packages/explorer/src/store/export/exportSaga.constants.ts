/** Chunk and manifest fetches an export keeps in flight at once. */
export const EXPORT_FETCH_LANES = 4;

/** Chunks kept on the tile reader's device, as the live overlay's RESIDENT_CHUNK_LIMIT: about 277 MB. */
export const EXPORT_RESIDENT_CHUNK_LIMIT = 256;

/** Starts the failed line; the source's own reason follows. */
export const EXPORT_FAILED_PREFIX = 'The export stopped: ';

/** Why an export cannot freeze: no manifest has given the pixel yet, or the area is past the mosaic cap. */
export const EXPORT_NOT_READY = 'the mosaic has not loaded. Export once it has.';
