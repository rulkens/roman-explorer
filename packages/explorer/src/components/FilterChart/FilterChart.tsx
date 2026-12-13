/**
 * FilterChart — Roman's imaging filters on a wavelength axis, simplified from the
 * effective-area plot. Presentational: draws availability from `coverage`; the
 * colour mix arrives in `mix`.
 */

import cx from 'classnames';
import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { MixPick } from '../../@types/color/MixPick';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { chartBaseline } from '../../utils/filters/chartBaseline';
import {
    FILTER_COLOUR_LUMINANCE_NOTE,
    FILTER_COLOUR_MAP_NOTE,
} from './FilterColourMenu/FilterColourMenu.constants';
import { IMAGING_FILTERS } from '../../utils/filters/filters.constants';
import { layoutFilterChart } from '../../utils/filters/layoutFilterChart';
import { wavelengthToX } from '../../utils/filters/wavelengthToX';
import { coverageLabel } from '../../utils/selection/coverageLabel';
import FilterBand from './FilterBand/FilterBand';
import {
    FILTER_CHART_GEOMETRY,
    FILTER_CHART_GROUP_LABEL,
    FILTER_CHART_IMG_LABEL,
    FILTER_CHART_TICK_UNIT,
    FILTER_CHART_TICK_UNIT_GAP,
} from './FilterChart.constants';
import styles from './FilterChart.module.css';

/**
 * Props of the filter chart: which filters a set of skycells has, and the colour mix.
 */
export type FilterChartProps = {
    /** Lit filters; any other table filter draws as a dim outline. */
    readonly coverage: FilterCoverage[];
    /** A lit filter with count < skycellCount is labelled `F146·4`. */
    readonly skycellCount: number;
    /** The colour mix; only bands with a layer wear their own colour. */
    readonly mix: MixLayer[];
    /** What each mixed filter draws as; the colour menu shows it beside Auto while Auto is the pick. */
    readonly colours?: Record<FilterId, Vec3>;
    /** The mixed filter the luminance step takes (no colour of its own), else null. */
    readonly luminance?: FilterId | null;
    /** The colour step is a map: every band takes no hue. */
    readonly colormap?: boolean;
    /** Absent: display only. */
    readonly onPick?: (filter: string, pick: MixPick) => void;
};

function FilterChart({
    coverage,
    skycellCount,
    mix,
    colours,
    luminance = null,
    colormap = false,
    onPick,
}: FilterChartProps): ReactNode {
    const geometry = FILTER_CHART_GEOMETRY;
    const baseline = chartBaseline(geometry);
    const height = baseline + geometry.tickRowHeight;
    const lastTick = geometry.ticksUm.length - 1;
    const asGroup = { role: 'group', 'aria-label': FILTER_CHART_GROUP_LABEL };
    const asImage = {
        role: 'img',
        'aria-label': [FILTER_CHART_IMG_LABEL, ...coverage.map((c) => c.filter)].join(' '),
    };
    return (
        <svg
            className={styles.root}
            viewBox={`0 0 ${geometry.width} ${height}`}
            {...(onPick ? asGroup : asImage)}
        >
            {layoutFilterChart(IMAGING_FILTERS, geometry).map((layout) => {
                const covered = coverage.find((c) => c.filter === layout.filter);
                const layer = mix.find((l) => l.filter === layout.filter);
                const noHue =
                    layout.filter === luminance
                        ? FILTER_COLOUR_LUMINANCE_NOTE
                        : colormap
                          ? FILTER_COLOUR_MAP_NOTE
                          : null;
                // A hue the filter cannot take draws as Auto, so the band and menu show Auto.
                const picked = layer ? (layer.color ?? 'auto') : 'off';
                const pick = noHue !== null && picked !== 'off' ? 'auto' : picked;
                return (
                    <FilterBand
                        key={layout.filter}
                        layout={layout}
                        label={
                            covered
                                ? coverageLabel(covered.filter, covered.count, skycellCount)
                                : layout.filter
                        }
                        lit={covered !== undefined}
                        pick={pick}
                        autoColour={pick === 'auto' ? colours?.[layout.filter] : undefined}
                        noHue={noHue}
                        onPick={onPick && ((pick) => onPick(layout.filter, pick))}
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
            {geometry.ticksUm.map((um) => (
                <text
                    key={um}
                    className={styles.tick}
                    x={wavelengthToX(um, geometry)}
                    y={baseline + geometry.tickRowHeight / 2}
                >
                    {um.toFixed(1)}
                </text>
            ))}
            {/* Its own text, so the last number stays centred on its tick. */}
            <text
                className={cx(styles.tick, styles.unit)}
                x={wavelengthToX(geometry.ticksUm[lastTick], geometry)}
                y={baseline + geometry.tickRowHeight / 2}
                dx={FILTER_CHART_TICK_UNIT_GAP}
            >
                {FILTER_CHART_TICK_UNIT}
            </text>
        </svg>
    );
}

export default FilterChart;
