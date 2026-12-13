/**
 * The stream's resident chunk list after one chunk arrived, as `touchResident` answers it.
 * `resident` is the new list of chunkIds, least recently used first.
 * `evicted` are the chunkIds to drop from the overlay.
 */
export type ResidentUpdate = { resident: string[]; evicted: string[] };
