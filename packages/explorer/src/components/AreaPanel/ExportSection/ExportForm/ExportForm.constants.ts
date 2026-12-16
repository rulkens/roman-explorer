import type { ExportFormat } from '../../../../@types/mosaic/export/ExportFormat';

export const LEVEL_LABEL = 'Level';
export const FILTERS_LEGEND = 'Filters';
export const FORMAT_LEGEND = 'Format';
export const EXPORT_LABEL = 'Export';

export const FORMATS: ExportFormat[] = ['tiffSet', 'psb'];
export const FORMAT_LABELS: Record<ExportFormat, string> = {
    tiffSet: 'TIFF folder',
    psb: 'Layered PSB',
};
