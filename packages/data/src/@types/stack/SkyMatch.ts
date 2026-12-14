import type { VisitOffsets } from './VisitOffsets';

/**
 * The sky match of a pair's visits: each visit's offsets, in visit order, and how many connected components
 * the solve found (1 when every visit is levelled against every other; more means separate zero points).
 */
export type SkyMatch = { visits: VisitOffsets[]; components: number };
