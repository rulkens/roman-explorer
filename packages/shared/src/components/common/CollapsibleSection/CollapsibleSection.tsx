/**
 * CollapsibleSection — a foldable titled group inside a panel, ported from skymap's
 * settings panel. Open state is session-only; a closed body is `inert` so its
 * controls leave the tab order while still rendered for the height animation.
 * Escape inside an open section closes it and hands focus to the header, which the
 * inert body would otherwise drop; anything inner that closes on Escape stops it first.
 * Opening it scrolls it into a scrolling panel's view: below the fold, nothing would answer.
 */

import { useRef, useState, type KeyboardEvent, type ReactNode, type TransitionEvent } from 'react';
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
    const header = useRef<HTMLButtonElement>(null);
    const root = useRef<HTMLElement>(null);

    function onKeyDown(event: KeyboardEvent) {
        if (event.key !== 'Escape' || event.repeat || !open) return;
        event.stopPropagation();
        setOpen(false);
        header.current?.focus();
    }

    function toggle() {
        setOpen(!open);
        // Without motion the body is full height by the next frame; with it, the transition end follows.
        if (!open) requestAnimationFrame(reveal);
    }

    function reveal() {
        root.current?.scrollIntoView({ block: 'nearest' });
    }

    function onTransitionEnd(event: TransitionEvent) {
        if (open && event.target === event.currentTarget) reveal();
    }

    return (
        <section ref={root} onKeyDown={onKeyDown}>
            <button
                ref={header}
                type="button"
                className={styles.header}
                onClick={toggle}
                aria-expanded={open}
            >
                <span className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true">
                    ▸
                </span>
                <span className={styles.title}>{title}</span>
            </button>
            <div
                className={cx(styles.bodyWrapper, open && styles.bodyWrapperOpen)}
                inert={!open}
                onTransitionEnd={onTransitionEnd}
            >
                <div className={styles.body}>{children}</div>
            </div>
        </section>
    );
}

export default CollapsibleSection;
