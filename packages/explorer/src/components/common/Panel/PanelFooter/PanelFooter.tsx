import type { ReactNode } from 'react';
import styles from './PanelFooter.module.css';

/**
 * Props of a panel's bottom row, which stays on screen while the content scrolls.
 */
export type PanelFooterProps = {
    readonly children: ReactNode;
};

function PanelFooter({ children }: PanelFooterProps): ReactNode {
    return <footer className={styles.root}>{children}</footer>;
}

export default PanelFooter;
