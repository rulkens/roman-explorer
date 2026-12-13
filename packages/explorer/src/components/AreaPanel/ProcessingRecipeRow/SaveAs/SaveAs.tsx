/**
 * SaveAs — the Save as… button, which opens a name field in its place. Escape closes the field
 * and keeps what was typed; Enter saves. Either way focus goes back to the button, so the next
 * key still works.
 */

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import cx from 'classnames';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import { NAME_KEYS_HINT, NAME_LABEL, NAME_PLACEHOLDER, SAVE_AS_LABEL } from './SaveAs.constants';
import styles from './SaveAs.module.css';

/**
 * Props of the Save as… control.
 * `onSaveAs` gets the trimmed, non-empty name; an empty name keeps the field open.
 */
export type SaveAsProps = {
    readonly onSaveAs: (name: string) => void;
};

function SaveAs({ onSaveAs }: SaveAsProps): ReactNode {
    const [naming, setNaming] = useState(false);
    const [draft, setDraft] = useState('');
    const button = useRef<HTMLButtonElement>(null);
    const closedByKey = useRef(false);

    useEffect(() => {
        if (naming || !closedByKey.current) return;
        closedByKey.current = false;
        button.current?.focus();
    }, [naming]);

    function close() {
        closedByKey.current = true;
        setNaming(false);
    }
    function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Escape') {
            e.stopPropagation();
            close();
        }
        if (e.key !== 'Enter') return;
        // Focus moves to the button within this keydown; unprevented, its keypress clicks it open again.
        e.preventDefault();
        const name = draft.trim();
        // A nameless processing recipe would fail to load next time, so an empty name stays open.
        if (!name) return;
        onSaveAs(name);
        setDraft('');
        close();
    }

    if (!naming)
        return (
            <div className={styles.root}>
                <Button ref={button} variant="ghost" onClick={() => setNaming(true)}>
                    {SAVE_AS_LABEL}
                </Button>
            </div>
        );
    return (
        <div className={cx(styles.root, styles.open)}>
            <label className={styles.label}>
                {NAME_LABEL}
                <input
                    className={styles.name}
                    type="text"
                    autoFocus
                    autoComplete="off"
                    placeholder={NAME_PLACEHOLDER}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={onKeyDown}
                />
            </label>
            <span className={styles.keys}>{NAME_KEYS_HINT}</span>
        </div>
    );
}

export default SaveAs;
