/**
 * CollapsibleSection — a foldable titled group inside a panel, ported from skymap's
 * settings panel. Open state is session-only; a closed body is `inert` so its
 * controls leave the tab order while still rendered for the height animation.
 */

import { useState, type ReactNode } from 'react';
import cx from 'classnames';
import styles from './CollapsibleSection.module.css';

/**
 * CollapsibleSection's props: the header's `title` and the body as children.
 * `defaultOpen` only seeds the open state; it is not controlled afterwards.
 */
export type CollapsibleSectionProps = {
    readonly title: string;
    readonly defaultOpen?: boolean;
    readonly children: ReactNode;
};

function CollapsibleSection({
    title,
    defaultOpen = false,
    children,
}: CollapsibleSectionProps): ReactNode {
    const [open, setOpen] = useState(defaultOpen);

    return (
        <section>
            <button
                type="button"
                className={styles.header}
                onClick={() => setOpen((value) => !value)}
                aria-expanded={open}
            >
                <span className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true">
                    ▸
                </span>
                <span className={styles.title}>{title}</span>
            </button>
            <div className={cx(styles.bodyWrapper, open && styles.bodyWrapperOpen)} inert={!open}>
                <div className={styles.body}>{children}</div>
            </div>
        </section>
    );
}

export default CollapsibleSection;
