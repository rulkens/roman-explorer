import { useContext } from 'react';
import type { ReactNode } from 'react';
import IconButton from '@roman-explorer/shared/components/common/IconButton/IconButton';
import CloseIcon from '@roman-explorer/shared/components/icons/CloseIcon/CloseIcon';
import { PanelHeadingIdContext } from '../PanelHeadingIdContext';
import {
    CLOSE_ICON_SIZE,
    CLOSE_LABEL,
} from '@roman-explorer/shared/components/icons/CloseIcon/CloseIcon.constants';
import styles from './PanelHeader.module.css';

/**
 * Props of a panel's title row: its heading, which names the panel, then optional panel-level `actions`
 * (icon buttons) and an optional Close, which always comes last. Without either the row is the heading alone.
 */
export type PanelHeaderProps = {
    readonly title: string;
    readonly actions?: ReactNode;
    readonly onClose?: () => void;
};

function PanelHeader({ title, actions, onClose }: PanelHeaderProps): ReactNode {
    const headingId = useContext(PanelHeadingIdContext);
    return (
        <header className={styles.root}>
            <h2 id={headingId} className={styles.heading}>
                {title}
            </h2>
            {actions}
            {onClose && (
                <IconButton label={CLOSE_LABEL} onClick={onClose}>
                    <CloseIcon size={CLOSE_ICON_SIZE} />
                </IconButton>
            )}
        </header>
    );
}

export default PanelHeader;
