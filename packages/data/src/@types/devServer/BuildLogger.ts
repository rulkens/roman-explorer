import type { Logger } from 'vite';

/**
 * The slice of Vite's logger a coadd build writes to; tests pass a stub.
 * `info` gets build timings; `warn` a science block that carries no checksum.
 */
export type BuildLogger = Pick<Logger, 'info' | 'warn'>;
