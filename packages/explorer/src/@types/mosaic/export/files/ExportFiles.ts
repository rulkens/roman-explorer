import type { ExportFormat } from '../ExportFormat';
import type { ExportTarget } from './ExportTarget';

/**
 * The picker an export asks for its target; null when the person dismisses it.
 * Must be the first await of the export: Chromium needs the click's user activation.
 */
export type ExportFiles = {
    pick(format: ExportFormat, baseName: string): Promise<ExportTarget | null>;
};
