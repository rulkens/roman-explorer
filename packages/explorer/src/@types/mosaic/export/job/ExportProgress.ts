/**
 * A running export's two counts, in order: `ready` of `coadds` built to the export's level (every coadd × filter
 * of the scene), then `done` of `total` tiles read back (every stage of every band).
 */
export type ExportProgress = { ready: number; coadds: number; done: number; total: number };
