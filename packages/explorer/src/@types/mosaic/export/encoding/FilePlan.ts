import type { Placement } from './Placement';

/**
 * One output file: its `name`, its total `size` in bytes and the `fixed` placements
 * (headers, tables, profile) that do not depend on pixel data, written when the file opens.
 */
export type FilePlan = { name: string; size: number; fixed: Placement[] };
