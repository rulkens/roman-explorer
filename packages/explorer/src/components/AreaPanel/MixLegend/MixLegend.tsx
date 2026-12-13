/** MixLegend — the colour each filter in the mix takes in the image, which the chart's bands do not show. */

import cx from 'classnames';
import type { CSSProperties, ReactNode } from 'react';
import { useId } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { FilterColor } from '../../../@types/color/FilterColor';
import { cssRgb } from '../../../utils/color/css/cssRgb';
import { MIX_LEGEND_LABEL, MIX_LEGEND_LUMINANCE_LABEL } from './MixLegend.constants';
import styles from './MixLegend.module.css';

/**
 * Props of the mix legend: one swatch per entry of `colors`.
 * `colors` are each filter's colour under the processing recipe (`layerColours`): mode and picks resolved.
 */
export type MixLegendProps = {
    readonly colors: FilterColor[];
    /** The mixed filter the luminance step names, else null. */
    readonly luminance: FilterId | null;
};

function MixLegend({ colors, luminance }: MixLegendProps): ReactNode {
    const labelId = useId();
    return (
        <div className={styles.root}>
            <span id={labelId} className={styles.label}>
                {MIX_LEGEND_LABEL}
            </span>
            <ul className={styles.list} aria-labelledby={labelId}>
                {colors.map(({ filter, color }) => (
                    <li key={filter} className={styles.entry}>
                        <span
                            className={styles.swatch}
                            style={{ '--swatch': cssRgb(color) } as CSSProperties}
                        />
                        {filter}
                    </li>
                ))}
                {luminance && (
                    <li className={cx(styles.entry, styles.luminance)}>
                        <span className={styles.swatch} />
                        {MIX_LEGEND_LUMINANCE_LABEL}
                    </li>
                )}
            </ul>
        </div>
    );
}

export default MixLegend;
