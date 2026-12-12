/**
 * FilterChart — Roman's imaging filters on a wavelength axis, simplified from the
 * effective-area plot. Presentational: draws availability from `coverage`; the
 * selection and its colours arrive in `selected`.
 */

import type { ReactNode } from 'react';
import type { FilterColor } from '../../@types/color/FilterColor';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { chartBaseline } from '../../utils/filters/chartBaseline';
import { IMAGING_FILTERS } from '../../utils/filters/filters.constants';
import { layoutFilterChart } from '../../utils/filters/layoutFilterChart';
import { wavelengthToX } from '../../utils/filters/wavelengthToX';
import { coverageLabel } from '../../utils/selection/coverageLabel';
import FilterBand from './FilterBand/FilterBand';
import {
    FILTER_CHART_GEOMETRY,
    FILTER_CHART_IMG_LABEL,
    FILTER_CHART_TICK_UNIT,
} from './FilterChart.constants';
import styles from './FilterChart.module.css';

export type FilterChartProps = {
    /** Lit filters; any other table filter draws as a dim outline. */
    readonly coverage: FilterCoverage[];
    /** A lit filter with count < skycellCount is labelled `F146·4`. */
    readonly skycellCount: number;
    /** The colour mix: each selected filter with its colour. */
    readonly selected: FilterColor[];
    /** Absent: display only. */
    readonly onToggle?: (filter: string) => void;
};

function FilterChart({ coverage, skycellCount }: FilterChartProps): ReactNode {
    const geometry = FILTER_CHART_GEOMETRY;
    const baseline = chartBaseline(geometry);
    const height = baseline + geometry.tickRowHeight;
    const lastTick = geometry.ticksUm.length - 1;
    return (
        <svg
            className={styles.root}
            viewBox={`0 0 ${geometry.width} ${height}`}
            role="img"
            aria-label={[FILTER_CHART_IMG_LABEL, ...coverage.map((c) => c.filter)].join(' ')}
        >
            {layoutFilterChart(IMAGING_FILTERS, geometry).map((layout) => {
                const lit = coverage.find((c) => c.filter === layout.filter);
                return (
                    <FilterBand
                        key={layout.filter}
                        layout={layout}
                        label={
                            lit ? coverageLabel(lit.filter, lit.count, skycellCount) : layout.filter
                        }
                        lit={lit !== undefined}
                    />
                );
            })}
            <line
                className={styles.baseline}
                x1={0}
                x2={geometry.width}
                y1={baseline}
                y2={baseline}
            />
            {geometry.ticksUm.map((um, i) => (
                <text
                    key={um}
                    className={styles.tick}
                    x={wavelengthToX(um, geometry)}
                    y={baseline + geometry.tickRowHeight / 2}
                >
                    {i === lastTick ? `${um.toFixed(1)} ${FILTER_CHART_TICK_UNIT}` : um.toFixed(1)}
                </text>
            ))}
        </svg>
    );
}

export default FilterChart;
