import cx from 'classnames';
import type { ReactNode } from 'react';
import {
    SELECT_ARMED_HINT,
    SELECT_CLICK_HINT,
    SELECT_KEY,
    SELECT_LABEL,
} from './SelectToolButton.constants';
import styles from './SelectToolButton.module.css';

export type SelectToolButtonProps = {
    readonly armed: boolean;
    readonly onToggle: () => void;
};

function SelectToolButton({ armed, onToggle }: SelectToolButtonProps): ReactNode {
    return (
        <button
            type="button"
            className={cx(styles.root, armed && styles.armed)}
            aria-pressed={armed}
            title={SELECT_CLICK_HINT}
            onClick={onToggle}
        >
            <span className={styles.label}>{armed ? SELECT_ARMED_HINT : SELECT_LABEL}</span>
            <kbd className={styles.key}>{SELECT_KEY.toUpperCase()}</kbd>
        </button>
    );
}

export default SelectToolButton;
