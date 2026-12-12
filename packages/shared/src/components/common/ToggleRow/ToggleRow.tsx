/**
 * ToggleRow — a label with a pill switch at its right edge, the whole row the hit
 * area. A native checkbox with role="switch", so Space and the screen-reader state
 * come with the browser.
 */

import type { ReactNode } from 'react';
import styles from './ToggleRow.module.css';

export type ToggleRowProps = {
    readonly label: string;
    readonly checked: boolean;
    readonly onChange: () => void;
};

function ToggleRow({ label, checked, onChange }: ToggleRowProps): ReactNode {
    return (
        <label className={styles.root}>
            {label}
            <input
                type="checkbox"
                role="switch"
                className={styles.switch}
                checked={checked}
                onChange={onChange}
            />
        </label>
    );
}

export default ToggleRow;
