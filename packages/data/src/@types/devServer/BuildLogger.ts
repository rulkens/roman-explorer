import type { Logger } from 'vite';

/** The slice of Vite's logger a coadd build writes to; tests pass a stub. */
export type BuildLogger = Pick<Logger, 'info' | 'warn'>;
