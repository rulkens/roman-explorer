import type { ExportFormat } from '../../../../@types/mosaic/export/ExportFormat';
import type { ExportDelivery } from '../../../../@types/mosaic/export/files/ExportDelivery';

export const LEVEL_LABEL = 'Level';
export const FILTERS_LEGEND = 'Filters';
export const FORMAT_LEGEND = 'Format';
export const EXPORT_LABEL = 'Export';

export const FORMATS: ExportFormat[] = ['tiffSet', 'psb'];
/** Per format, what the person gets by each delivery: a downloaded TIFF set is one zip. */
export const FORMAT_LABELS: Record<ExportFormat, Record<ExportDelivery, string>> = {
    tiffSet: { picked: 'TIFF folder', download: 'TIFF set (.zip)' },
    psb: { picked: 'Layered PSB', download: 'Layered PSB' },
};
