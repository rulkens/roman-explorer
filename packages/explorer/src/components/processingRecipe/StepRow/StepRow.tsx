/**
 * StepRow — one step in the step editor: an on/off switch (an empty slot for a step that is always
 * on), its label, and its fields, which expand while open. Escape closes an open row
 * before the section around it sees the key, and focus returns to the row's toggle so the next key
 * still works. A step whose switching on would break a cross-step rule has its switch disabled and
 * says why (`enableNote`). An opened row scrolls into the panel's view once expanded, so its fields
 * never open below the fold. Reset sits over the toggle's middle column, a sibling and not a child (a
 * button cannot hold a button), so its click never opens the row.
 */

import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode, TransitionEvent } from 'react';
import cx from 'classnames';
import ResetButton from '@roman-explorer/shared/components/common/ResetButton/ResetButton';
import { REQUIRED_LABEL, RESET_STEP_LABEL } from './StepRow.constants';
import styles from './StepRow.module.css';

/**
 * Props of one step's row in the step editor.
 * `children` are the step's fields: mounted while given, so closing animates; shown while `open`.
 */
export type StepRowProps = {
    readonly label: string;
    readonly enabled: boolean;
    readonly open: boolean;
    /** The issue switching this step on would add; null once the step is on. */
    readonly enableNote?: string | null;
    /** Why the step, though on, draws nothing now. */
    readonly idleNote?: string;
    /** Absent when there is nothing to edit: a step with no fields, or one switched off. */
    readonly onToggle?: () => void;
    /** Absent for a step that is always on (a required step, the fixed prep): no switch shows. */
    readonly onEnable?: (on: boolean) => void;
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
    enableNote,
    idleNote,
    onToggle,
    onEnable,
    onReset,
    changed = false,
    children,
}: StepRowProps): ReactNode {
    const toggle = useRef<HTMLButtonElement>(null);
    const toggleSwitch = useRef<HTMLInputElement>(null);
    const root = useRef<HTMLDivElement>(null);
    const noteId = useId();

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
                        disabled={!!enableNote}
                        aria-describedby={enableNote ? noteId : undefined}
                        onChange={(event) => onEnable(event.target.checked)}
                    />
                </label>
            ) : (
                <span className={styles.mark}>
                    <span className={styles.unseen}>{REQUIRED_LABEL}</span>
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
                    <span className={styles.label}>{label}</span>
                    <span
                        className={cx(styles.chevron, open && styles.chevronOpen)}
                        aria-hidden="true"
                    >
                        ›
                    </span>
                </button>
            ) : (
                <span className={styles.fixed}>
                    <span className={styles.label}>{label}</span>
                </span>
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
            {enableNote && (
                <p id={noteId} className={styles.note}>
                    {enableNote}
                </p>
            )}
            {idleNote && <p className={styles.note}>{idleNote}</p>}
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
