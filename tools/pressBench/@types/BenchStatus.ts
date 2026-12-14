/**
 * How far the app has got with a frame, as the bench polls it.
 * `ready`: the mosaic is ready with every coadd done. `hash`: a digest of the overlay's current frame.
 * `detail`: the human-readable line the bench logs.
 */
export type BenchStatus = { ready: boolean; hash: string; detail: string };
