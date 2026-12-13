import cx from 'classnames';
import type { ReactNode } from 'react';
import styles from './PanelContent.module.css';

/**
 * Props of a panel's body, between its header and footer: full width, edge to edge.
 * Children stack with `--panel-content-gap` between them; a PanelSection holds them in from the edges.
 */
export type PanelContentProps = {
    /** Set when the caller caps the panel's height: only the content scrolls, under edge fades, between hairlines. */
    readonly scrollable?: boolean;
    readonly children: ReactNode;
};

function PanelContent({ scrollable = false, children }: PanelContentProps): ReactNode {
    const content = (
        <div className={cx(styles.root, scrollable && styles.scrollable)}>{children}</div>
    );
    // The hairlines sit on a frame around the scroll box: the box's fade mask would erase its own border.
    return scrollable ? <div className={styles.frame}>{content}</div> : content;
}

export default PanelContent;
