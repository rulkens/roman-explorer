import type { ExportFormat } from '../ExportFormat';
import type { ExportDelivery } from './ExportDelivery';
import type { ExportTarget } from './ExportTarget';

/**
 * The picker an export asks for its target; null when the person dismisses it.
 * Must be the first await of the export: Chromium needs the click's user activation.
 * `deliveries` is how each format's `pick` will deliver, for the choices to name what the person gets.
 */
export type ExportFiles = {
    deliveries: Record<ExportFormat, ExportDelivery>;
    pick(format: ExportFormat, baseName: string): Promise<ExportTarget | null>;
};
