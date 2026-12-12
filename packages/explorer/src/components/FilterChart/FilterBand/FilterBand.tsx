/**
 * FilterBand — one filter's shape and label inside the FilterChart SVG.
 *
 * A lit band is filled; a band the skycell or selection lacks is a dim outline.
 */

import cx from 'classnames';
import type { ReactNode } from 'react';
import type { BandLayout } from '../../../@types/filters/BandLayout';
import styles from './FilterBand.module.css';

export type FilterBandProps = {
    readonly layout: BandLayout;
    readonly label: string;
    readonly lit: boolean;
};

function FilterBand({ layout, label, lit }: FilterBandProps): ReactNode {
    return (
        <g className={cx(styles.root, layout.wide && styles.wide, !lit && styles.missing)}>
            <path className={styles.shape} d={layout.path} />
            <text
                className={styles.label}
                x={layout.label.x}
                y={layout.label.y}
                textAnchor={layout.label.anchor}
            >
                {label}
            </text>
        </g>
    );
}

export default FilterBand;
