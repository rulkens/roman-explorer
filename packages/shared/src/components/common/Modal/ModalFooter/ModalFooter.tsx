import type { ReactNode } from 'react';
import styles from './ModalFooter.module.css';

/**
 * Props of a modal's action row: its buttons, the primary (`type="submit"`) last, at the right.
 */
export type ModalFooterProps = {
    readonly children: ReactNode;
};

function ModalFooter({ children }: ModalFooterProps): ReactNode {
    return <footer className={styles.root}>{children}</footer>;
}

export default ModalFooter;
