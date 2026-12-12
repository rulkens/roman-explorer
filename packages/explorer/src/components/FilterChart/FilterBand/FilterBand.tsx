/**
 * FilterBand — one filter's shape and label inside the FilterChart SVG.
 *
 * A band in the mix wears its own hue (`--color-filter-<id>`); any other lit band is grey, and a
 * band the skycell or selection lacks is a dim outline. With `onToggle` a lit band is a button
 * over its `hit` box, pressed while in the mix.
 */

import cx from 'classnames';
import type { CSSProperties, ReactNode } from 'react';
import type { BandLayout } from '../../../@types/filters/BandLayout';
import styles from './FilterBand.module.css';

export type FilterBandProps = {
    readonly layout: BandLayout;
    readonly label: string;
    readonly lit: boolean;
    readonly inMix: boolean;
    readonly onToggle?: () => void;
};

function FilterBand({ layout, label, lit, inMix, onToggle }: FilterBandProps): ReactNode {
    const { hit } = layout;
    return (
        <g
            className={cx(
                styles.root,
                layout.wide && styles.wide,
                !lit && styles.missing,
                inMix && styles.inMix,
            )}
            style={
                {
                    '--band-hue': `var(--color-filter-${layout.filter.toLowerCase()})`,
                } as CSSProperties
            }
        >
            <path className={styles.shape} d={layout.path} />
            {/* The button's aria-label and aria-pressed carry name and state; read once. */}
            <text
                className={styles.label}
                x={layout.label.x}
                y={layout.label.y}
                textAnchor={layout.label.anchor}
                aria-hidden="true"
            >
                {label}
            </text>
            {lit && onToggle && (
                <foreignObject x={hit.x} y={hit.y} width={hit.width} height={hit.height}>
                    <button
                        type="button"
                        className={styles.hit}
                        aria-pressed={inMix}
                        aria-label={label}
                        onClick={onToggle}
                    />
                </foreignObject>
            )}
        </g>
    );
}

export default FilterBand;
