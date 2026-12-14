import { useMemo } from 'react';
import type { ReactNode } from 'react';
import type { OutputHistogram } from '../../../../@types/overlay/histogram/OutputHistogram';
import { binHeights } from '../../../../utils/mosaic/histogram/binHeights';
import { RGB_CHANNELS } from '../../../../utils/mosaic/histogram/histogram.constants';
import { histogramPaths } from '../../../../utils/mosaic/histogram/histogramPaths';
import { HISTOGRAM_CHART_LABEL, HISTOGRAM_GEOMETRY } from '../OutputHistogram.constants';
import styles from './HistogramChart.module.css';

/**
 * Props of the histogram chart: the three channels drawn additively.
 */
export type HistogramChartProps = { readonly histogram: OutputHistogram };

function HistogramChart({ histogram }: HistogramChartProps): ReactNode {
    const { width, height } = HISTOGRAM_GEOMETRY;
    const paths = useMemo(
        () => histogramPaths(binHeights(histogram), HISTOGRAM_GEOMETRY),
        [histogram],
    );
    return (
        <svg
            className={styles.root}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={HISTOGRAM_CHART_LABEL}
        >
            {RGB_CHANNELS.map((channel) => (
                <path key={channel} className={styles[channel]} d={paths[channel]} />
            ))}
        </svg>
    );
}

export default HistogramChart;
