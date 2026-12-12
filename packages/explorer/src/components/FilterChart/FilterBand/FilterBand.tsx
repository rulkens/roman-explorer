/**
 * FilterBand — one filter's shape and label inside the FilterChart SVG.
 *
 * Every band wears its own hue (`--color-filter-<id>`); a band the skycell or selection lacks
 * is a dim outline. With `onToggle` a lit band is a button over its `hit` box. A selected band
 * shows a check-mark chip in its colour in the mix.
 */

import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import cx from 'classnames';
import type { CSSProperties, ReactNode } from 'react';
import type { BandLayout } from '../../../@types/filters/BandLayout';
import { cssRgb } from '../../../utils/color/cssRgb';
import { prefersDarkInk } from '../../../utils/color/prefersDarkInk';
import { FILTER_CHART_CHECK, FILTER_CHART_CHECK_RADIUS } from '../FilterChart.constants';
import styles from './FilterBand.module.css';

export type FilterBandProps = {
    readonly layout: BandLayout;
    readonly label: string;
    readonly lit: boolean;
    /** Its colour in the mix, when selected. */
    readonly mix?: Vec3;
    readonly onToggle?: () => void;
};

function FilterBand({ layout, label, lit, mix, onToggle }: FilterBandProps): ReactNode {
    const selected = mix !== undefined;
    const { hit, check } = layout;
    return (
        <g
            className={cx(
                styles.root,
                layout.wide && styles.wide,
                !lit && styles.missing,
                selected && styles.selected,
            )}
            style={
                {
                    '--band-hue': `var(--color-filter-${layout.filter.toLowerCase()})`,
                    '--band-mix': mix && cssRgb(mix),
                } as CSSProperties
            }
        >
            <path className={styles.shape} d={layout.path} />
            <text
                className={styles.label}
                x={layout.label.x}
                y={layout.label.y}
                textAnchor={layout.label.anchor}
            >
                {label}
            </text>
            {selected && (
                <g className={cx(styles.check, prefersDarkInk(mix) && styles.darkInk)}>
                    <circle cx={check.x} cy={check.y} r={FILTER_CHART_CHECK_RADIUS} />
                    <text x={check.x} y={check.y}>
                        {FILTER_CHART_CHECK}
                    </text>
                </g>
            )}
            {lit && onToggle && (
                <foreignObject x={hit.x} y={hit.y} width={hit.width} height={hit.height}>
                    <button
                        type="button"
                        className={styles.hit}
                        aria-pressed={selected}
                        aria-label={label}
                        onClick={onToggle}
                    />
                </foreignObject>
            )}
        </g>
    );
}

export default FilterBand;
