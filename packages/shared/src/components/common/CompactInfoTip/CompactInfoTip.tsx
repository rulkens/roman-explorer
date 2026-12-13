/**
 * CompactInfoTip — a hover/focus label for chrome inside a frosted-glass surface.
 *
 * A `position: fixed` tip re-bases into the glass surface (a `backdrop-filter` ancestor
 * becomes its containing block) and lands on the button it labels. This one is
 * `position: absolute` inside a `position: relative` wrapper, so nothing re-bases it.
 * A disabled child still lets the wrapper reveal the tip: render disabled controls
 * WITHOUT this wrapper.
 */

import type { ReactNode } from 'react';
import cx from 'classnames';
import styles from './CompactInfoTip.module.css';

/**
 * CompactInfoTip's props: the tip's `label` and the control it labels as children.
 * `placement` puts the tip above or below the control.
 * `align` lines it up with the control's centre, start or end edge.
 */
export type CompactInfoTipProps = {
    /**
     * Tip content. A node, not a string: consumers compose multi-part tips.
     */
    readonly label: ReactNode;
    readonly placement?: 'top' | 'bottom';
    readonly align?: 'center' | 'start' | 'end';
    readonly children?: ReactNode;
};

function CompactInfoTip({
    label,
    placement = 'top',
    align = 'center',
    children,
}: CompactInfoTipProps): ReactNode {
    return (
        <span className={styles.root}>
            {children}
            <span
                role="tooltip"
                className={cx(
                    styles.tip,
                    placement === 'bottom' && styles.tipBottom,
                    align === 'start' && styles.tipStart,
                    align === 'end' && styles.tipEnd,
                )}
            >
                {label}
            </span>
        </span>
    );
}

export default CompactInfoTip;
