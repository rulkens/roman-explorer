/**
 * FilterNumberInput — one per-filter override box. What is typed stays on screen while it is not a
 * value yet ("0" on the way to "0.5" where only values above 0 count); every value it becomes is
 * committed at once. Blur or Enter drops the typing and shows the stored override again.
 */

import { useState } from 'react';
import type { ReactNode } from 'react';
import { parseOverride } from '../../../../utils/processingRecipe/editor/parseOverride';
import styles from './FilterNumberInput.module.css';

/**
 * Props of one per-filter override box: the stored override (absent: none) and its bound.
 * `onChange` without a value clears the override; it never gets one at or below `above`.
 */
export type FilterNumberInputProps = {
    readonly value?: number;
    readonly above: number;
    readonly label: string;
    /** The value a blank box draws with. */
    readonly placeholder: string;
    readonly disabled: boolean;
    readonly onChange: (value?: number) => void;
};

function FilterNumberInput({
    value,
    above,
    label,
    placeholder,
    disabled,
    onChange,
}: FilterNumberInputProps): ReactNode {
    const [draft, setDraft] = useState<string | null>(null);
    return (
        <input
            type="number"
            step="any"
            inputMode="decimal"
            className={styles.root}
            disabled={disabled}
            aria-label={label}
            placeholder={placeholder}
            value={draft ?? value ?? ''}
            onChange={({ target }) => {
                setDraft(target.value);
                // A half-typed number ("0.") reads as '' with badInput: not a value yet, not a clear.
                const parsed = target.validity.badInput ? null : parseOverride(target.value, above);
                if (parsed !== null) onChange(parsed);
            }}
            onBlur={() => setDraft(null)}
            onKeyDown={(event) => event.key === 'Enter' && setDraft(null)}
        />
    );
}

export default FilterNumberInput;
