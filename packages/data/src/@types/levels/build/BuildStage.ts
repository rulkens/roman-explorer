/**
 * One step of preparing a coadd's float pyramid on the dev server, in the order a build runs them.
 * `source` reads the science block from MAST; `verify` checks its MD5 and decodes it; `mask` marks
 * saturated cores; `crop` cuts the core and edges; `bin` makes the levels and writes them to disk.
 * The explorer's Prepare rows are one per stage (`BUILD_STAGES`).
 */
export type BuildStage = 'source' | 'verify' | 'mask' | 'crop' | 'bin';
