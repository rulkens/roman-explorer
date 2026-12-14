import type { HistogramGeometry } from '../../../@types/overlay/histogram/HistogramGeometry';
import { HISTOGRAM_LEVELS } from '../../../utils/mosaic/histogram/histogram.constants';

export const HISTOGRAM_TITLE = 'Histogram';
export const HISTOGRAM_EMPTY = 'No mosaic pixels on screen';
export const HISTOGRAM_CHART_LABEL = 'Histogram of the mosaic on screen';

export const HISTOGRAM_GEOMETRY: HistogramGeometry = { width: HISTOGRAM_LEVELS, height: 64 };
