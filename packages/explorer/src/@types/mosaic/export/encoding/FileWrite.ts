import type { Placement } from './Placement';

/**
 * A placement addressed to a file by name.
 * What `Encoder.place` returns for a band.
 */
export type FileWrite = Placement & { file: string };
