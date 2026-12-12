import type { ReactNode } from 'react';
import styles from './LayerToggle.module.css';

export type LayerToggleProps = {
    readonly label: string;
    readonly visible: boolean;
    readonly onToggle: () => void;
};

function LayerToggle({ label, visible, onToggle }: LayerToggleProps): ReactNode {
    return (
        <label className={styles.root}>
            <input type="checkbox" className={styles.box} checked={visible} onChange={onToggle} />
            {label}
        </label>
    );
}

export default LayerToggle;
