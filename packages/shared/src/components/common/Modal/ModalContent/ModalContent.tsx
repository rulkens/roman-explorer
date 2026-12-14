import type { ReactNode } from 'react';
import styles from './ModalContent.module.css';

/**
 * Props of a modal's body, between its header and footer: the fields, stacked.
 */
export type ModalContentProps = {
    readonly children: ReactNode;
};

function ModalContent({ children }: ModalContentProps): ReactNode {
    return <div className={styles.root}>{children}</div>;
}

export default ModalContent;
