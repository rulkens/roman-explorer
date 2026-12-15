import type { GroupedSkycells } from '../GroupedSkycells';
import type { Region } from '../Region';

/**
 * The curated regions, and the inventory grouped into skycells with each pair's planned visits.
 * `skipped` counts unparsable inventory rows.
 */
export type VisitPlan = GroupedSkycells & { regions: Region[]; skipped: number };
