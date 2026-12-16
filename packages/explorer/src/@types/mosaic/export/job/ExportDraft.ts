import type { ExportLevel } from '../estimate/ExportLevel';
import type { FrozenExport } from './FrozenExport';

/**
 * What the selected area and the request make, as freezeExport builds it: the frozen export but its display row,
 * which only the saga reads, and every level the select offers, which only the estimate shows.
 */
export type ExportDraft = Omit<FrozenExport, 'display'> & { levels: ExportLevel[] };
