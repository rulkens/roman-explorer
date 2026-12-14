import type { ReactNode } from 'react';
import styles from './PanelSection.module.css';

/**
 * Props of a run of panel content held in from the panel's edges by `--panel-inset`.
 * Its children stack with `--panel-content-gap` between them, as PanelContent's do.
 */
export type PanelSectionProps = {
    readonly children: ReactNode;
};

function PanelSection({ children }: PanelSectionProps): ReactNode {
    return <div className={styles.root}>{children}</div>;
}

export default PanelSection;
