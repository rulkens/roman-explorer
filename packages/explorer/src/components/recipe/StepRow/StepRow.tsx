/**
 * StepRow — one render step in the step editor: on/off (or a tick for a required step), its
 * label and summary, and its fields when open. Escape closes an open row before the section
 * around it sees the key, and focus returns to the row's toggle so the next key still works.
 * A step whose switching on would break a cross-step rule has its checkbox disabled and says why
 * (`enableNote`). An opened row scrolls into the panel's view, so its fields never open below the fold.
 */

import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import cx from 'classnames';
import { REQUIRED_LABEL } from './StepRow.constants';
import styles from './StepRow.module.css';

/**
 * Props of one render step's row in the step editor.
 * `required` shows a tick in place of the on/off box; `enabled` false dims the summary.
 * `children` are the step's fields, shown while `open`.
 */
export type StepRowProps = {
    readonly label: string;
    readonly summary: string;
    readonly required: boolean;
    readonly enabled: boolean;
    readonly open: boolean;
    /** The issue switching this step on would add; the checkbox is disabled while the step is off. */
    readonly enableNote?: string | null;
    /** Absent when there is nothing to edit: a step with no fields, or one switched off. */
    readonly onToggle?: () => void;
    readonly onEnable: (on: boolean) => void;
    readonly children?: ReactNode;
};

function StepRow({
    label,
    summary,
    required,
    enabled,
    open,
    enableNote,
    onToggle,
    onEnable,
    children,
}: StepRowProps): ReactNode {
    const toggle = useRef<HTMLButtonElement>(null);
    const root = useRef<HTMLDivElement>(null);
    const noteId = useId();
    const blockNote = enabled ? null : enableNote;

    useEffect(() => {
        if (open) root.current?.scrollIntoView({ block: 'nearest' });
    }, [open]);

    function onKeyDown(event: KeyboardEvent) {
        if (event.key !== 'Escape' || event.repeat || !open) return;
        event.stopPropagation();
        onToggle?.();
        toggle.current?.focus();
    }

    const text = (
        <>
            <span className={styles.label}>{label}</span>
            <span className={cx(styles.summary, !enabled && styles.off)}>{summary}</span>
        </>
    );
    return (
        <div ref={root} className={styles.root} onKeyDown={onKeyDown}>
            {required ? (
                <span className={styles.mark} role="img" aria-label={REQUIRED_LABEL}>
                    ✓
                </span>
            ) : (
                <label className={styles.mark}>
                    <input
                        type="checkbox"
                        className={styles.check}
                        checked={enabled}
                        aria-label={label}
                        disabled={!!blockNote}
                        aria-describedby={blockNote ? noteId : undefined}
                        onChange={(event) => onEnable(event.target.checked)}
                    />
                </label>
            )}
            {onToggle ? (
                <button
                    ref={toggle}
                    type="button"
                    className={styles.toggle}
                    aria-expanded={open}
                    onClick={onToggle}
                >
                    {text}
                    <span
                        className={cx(styles.chevron, open && styles.chevronOpen)}
                        aria-hidden="true"
                    >
                        ›
                    </span>
                </button>
            ) : (
                <span className={styles.fixed}>{text}</span>
            )}
            {blockNote && (
                <p id={noteId} className={styles.note}>
                    {blockNote}
                </p>
            )}
            {open && <div className={styles.body}>{children}</div>}
        </div>
    );
}

export default StepRow;
