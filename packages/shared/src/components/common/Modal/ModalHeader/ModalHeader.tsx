import { useContext } from 'react';
import type { ReactNode } from 'react';
import IconButton from '../../IconButton/IconButton';
import CloseIcon from '../../../icons/CloseIcon/CloseIcon';
import { CLOSE_ICON_SIZE, CLOSE_LABEL } from '../../../icons/CloseIcon/CloseIcon.constants';
import { ModalTitleIdContext } from '../ModalTitleIdContext';
import styles from './ModalHeader.module.css';

/**
 * Props of a modal's title row: the title, which names the dialog, and its close button.
 * `onClose` is the same way out as Escape and Cancel.
 */
export type ModalHeaderProps = {
    readonly title: string;
    readonly onClose: () => void;
};

function ModalHeader({ title, onClose }: ModalHeaderProps): ReactNode {
    const titleId = useContext(ModalTitleIdContext);
    return (
        <header className={styles.root}>
            <h2 id={titleId} className={styles.title}>
                {title}
            </h2>
            <IconButton label={CLOSE_LABEL} onClick={onClose}>
                <CloseIcon size={CLOSE_ICON_SIZE} />
            </IconButton>
        </header>
    );
}

export default ModalHeader;
