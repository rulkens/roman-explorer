import { useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import cx from 'classnames';
import SearchIcon from '@roman-explorer/shared/components/icons/SearchIcon/SearchIcon';
import {
    SEARCH_ICON_SIZE,
    SEARCH_LABEL,
    SEARCH_PLACEHOLDER,
    notFoundMessage,
} from './SearchBox.constants';
import styles from './SearchBox.module.css';

/**
 * Props of the object-name search box.
 * `status` is the search slice's; 'notFound' shows an error under the field.
 * `onEdit` fires on every keystroke, so the parent can clear a stale 'notFound'.
 */
export type SearchBoxProps = {
    readonly status: 'idle' | 'searching' | 'notFound';
    readonly onSubmit: (name: string) => void;
    readonly onEdit: () => void;
};

function SearchBox({ status, onSubmit, onEdit }: SearchBoxProps): ReactNode {
    const [draft, setDraft] = useState('');
    const [submitted, setSubmitted] = useState('');

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const name = draft.trim();
        if (!name) return;
        setSubmitted(name);
        onSubmit(name);
    }

    return (
        <form
            className={cx(styles.root, status === 'notFound' && styles.invalid)}
            role="search"
            style={{ '--search-icon-size': `${SEARCH_ICON_SIZE}px` } as CSSProperties}
            onSubmit={handleSubmit}
        >
            <span className={styles.icon}>
                <SearchIcon size={SEARCH_ICON_SIZE} />
            </span>
            <input
                className={styles.input}
                type="search"
                aria-label={SEARCH_LABEL}
                placeholder={SEARCH_PLACEHOLDER}
                autoComplete="off"
                spellCheck={false}
                value={draft}
                onChange={(event) => {
                    setDraft(event.target.value);
                    onEdit();
                }}
            />
            {status === 'notFound' && (
                <p className={styles.error} role="alert">
                    {notFoundMessage(submitted)}
                </p>
            )}
            {status === 'searching' && <span className={styles.progress} aria-hidden="true" />}
        </form>
    );
}

export default SearchBox;
