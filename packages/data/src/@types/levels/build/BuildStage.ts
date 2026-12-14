/**
 * One step of preparing a coadd's float pyramid on the dev server, in the order a build runs them.
 * `source` reads each visit's blocks from MAST; `verify` checks their MD5s and decodes them; `stack`
 * combines the visits (nothing for one visit); `mask` marks saturated cores; `crop` cuts the core and edges; `bin` makes the levels and writes them to disk.
 * The explorer's Prepare rows are one per stage (`BUILD_STAGES`).
 */
export type BuildStage = 'source' | 'verify' | 'stack' | 'mask' | 'crop' | 'bin';
