import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ExportFormat } from './ExportFormat';

/**
 * The person's choices for an export (intent).
 * `skipped` rather than a filter list, so every filter of a new area starts ticked.
 */
export type ExportRequest = { level: number; format: ExportFormat; skipped: FilterId[] };
