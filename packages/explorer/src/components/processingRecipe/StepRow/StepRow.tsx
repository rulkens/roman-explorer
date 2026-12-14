/**
 * StepRow — one step in the step editor: a leading slot (the step's on/off switch, or the caller's
 * content such as a progress ring; empty for a step that is always on), its label, and its fields, which expand while open. Escape closes an open row
 * before the section around it sees the key, and focus returns to the row's toggle so the next key
 * still works. An opened row scrolls into the panel's view once expanded, so its fields
 * never open below the fold. Reset sits over the toggle's middle column, a sibling and not a child (a
 * button cannot hold a button), so its click never opens the row.
 */

import { useEffect, useRef } from 'react';
import type { KeyboardEvent, ReactNode, TransitionEvent } from 'react';
import cx from 'classnames';
import CompactInfoTip from '@roman-explorer/shared/components/common/CompactInfoTip/CompactInfoTip';
import ResetButton from '@roman-explorer/shared/components/common/ResetButton/ResetButton';
import { REQUIRED_LABEL, RESET_STEP_LABEL } from './StepRow.constants';
import styles from './StepRow.module.css';

/**
 * Props of one step's row in the step editor.
 * `children` are the step's fields: mounted while given, so closing animates; shown while `open`.
 * The leading slot has one owner: the step's switch (`onEnable`) or the caller's content (`lead`,
 * e.g. a progress ring), never both. Neither: the slot stays empty, the step always on.
 */
export type StepRowProps = (
    | { readonly onEnable: (on: boolean) => void; readonly lead?: never }
    | { readonly lead?: ReactNode; readonly onEnable?: never }
) & {
    readonly label: string;
    readonly enabled: boolean;
    readonly open: boolean;
    /** Why the step, though on, draws nothing now: a tip on its title, which is dotted-underlined while set. */
    readonly idleNote?: string;
    /** Absent when there is nothing to edit: a step with no fields. */
    readonly onToggle?: () => void;
    /** Absent for a step with nothing to reset (no fields, the fixed prep): no reset shows. */
    readonly onReset?: () => void;
    /** A reset would change the step; the reset is disabled otherwise. */
    readonly changed?: boolean;
    readonly children?: ReactNode;
};

function StepRow({
    label,
    enabled,
    open,
    idleNote,
    onToggle,
    onEnable,
    lead,
    onReset,
    changed = false,
    children,
}: StepRowProps): ReactNode {
    const toggle = useRef<HTMLButtonElement>(null);
    const toggleSwitch = useRef<HTMLInputElement>(null);
    const root = useRef<HTMLDivElement>(null);

    const reveal = () => root.current?.scrollIntoView({ block: 'nearest' });

    // Scrolls at once (no transition under reduced motion), then again once the body has grown.
    useEffect(() => {
        if (open) reveal();
    }, [open]);

    function onExpanded(event: TransitionEvent) {
        // The browser reports block-size by its physical longhand.
        if (open && event.target === event.currentTarget && event.propertyName === 'height')
            reveal();
    }

    function onKeyDown(event: KeyboardEvent) {
        if (event.key !== 'Escape' || event.repeat || !open) return;
        event.stopPropagation();
        onToggle?.();
        toggle.current?.focus();
    }

    // The reset disables itself once done, which would drop focus to the page: it moves to the row.
    function reset() {
        onReset?.();
        (toggle.current ?? toggleSwitch.current)?.focus();
    }

    const name = <span className={cx(styles.label, idleNote && styles.idle)}>{label}</span>;
    const title = idleNote ? (
        <CompactInfoTip label={idleNote} align="start">
            {name}
        </CompactInfoTip>
    ) : (
        name
    );

    return (
        <div ref={root} className={styles.root} onKeyDown={onKeyDown}>
            {onEnable ? (
                <label className={styles.mark}>
                    <input
                        ref={toggleSwitch}
                        type="checkbox"
                        role="switch"
                        className={styles.switch}
                        checked={enabled}
                        aria-label={label}
                        onChange={(event) => onEnable(event.target.checked)}
                    />
                </label>
            ) : (
                <span className={styles.mark}>
                    {lead ?? <span className={styles.unseen}>{REQUIRED_LABEL}</span>}
                </span>
            )}
            {onToggle ? (
                <button
                    ref={toggle}
                    type="button"
                    className={styles.toggle}
                    aria-expanded={open}
                    onClick={onToggle}
                >
                    {title}
                    <span
                        className={cx(styles.chevron, open && styles.chevronOpen)}
                        aria-hidden="true"
                    >
                        ›
                    </span>
                </button>
            ) : (
                <span className={styles.fixed}>{title}</span>
            )}
            {onReset && (
                <span className={styles.reset}>
                    <ResetButton
                        label={`${RESET_STEP_LABEL} ${label}`}
                        disabled={!changed}
                        onClick={reset}
                    />
                </span>
            )}
            {children && (
                <div
                    className={cx(styles.body, open && styles.bodyOpen)}
                    onTransitionEnd={onExpanded}
                >
                    {children}
                </div>
            )}
        </div>
    );
}

export default StepRow;
