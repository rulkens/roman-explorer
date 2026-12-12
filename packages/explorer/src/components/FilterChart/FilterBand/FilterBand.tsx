/**
 * FilterBand — one filter's shape and label inside the FilterChart SVG.
 *
 * A lit band is filled; a band the skycell or selection lacks is a dim outline. With
 * `onToggle` a lit band is a button over its `hit` box; `color` (the selection) draws either way.
 */

import cx from 'classnames';
import type { CSSProperties, ReactNode } from 'react';
import type { BandLayout } from '../../../@types/filters/BandLayout';
import { FILTER_CHART_CHECK } from '../FilterChart.constants';
import styles from './FilterBand.module.css';

export type FilterBandProps = {
    readonly layout: BandLayout;
    readonly label: string;
    readonly lit: boolean;
    /** CSS colour when selected. */
    readonly color?: string;
    readonly onToggle?: () => void;
};

function FilterBand({ layout, label, lit, color, onToggle }: FilterBandProps): ReactNode {
    const selected = color !== undefined;
    const { hit } = layout;
    return (
        <g
            className={cx(
                styles.root,
                layout.wide && styles.wide,
                !lit && styles.missing,
                selected && styles.selected,
            )}
            style={{ '--band-color': color } as CSSProperties}
        >
            <path className={styles.shape} d={layout.path} />
            <text
                className={styles.label}
                x={layout.label.x}
                y={layout.label.y}
                textAnchor={layout.label.anchor}
            >
                {selected ? `${FILTER_CHART_CHECK} ${label}` : label}
            </text>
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
