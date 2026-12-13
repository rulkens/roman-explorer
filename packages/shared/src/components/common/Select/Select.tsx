/**
 * Select — the shared dropdown, copied from skymap: a native `<select>`, customizable
 * (`appearance: base-select`) where the browser has it, plain and icon-less elsewhere.
 * React 19.2 rejects elements inside `<select>` other than `<option>`, and inside `<option>`
 * other than text (a dev console error), so the select's `<button>` and each option's icon
 * slot are made here and filled through portals. The button draws the chosen option over
 * hidden copies of every option, so the control is as wide as its longest option; with `fill`
 * the container sets the width instead, and a chosen name too long for it ends in an ellipsis.
 */
import cx from 'classnames';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { SelectGroup } from '../../../@types/components/SelectGroup';
import styles from './Select.module.css';

/**
 * Select's props: the chosen `value` among a fixed list of `options`, some of them grouped.
 * `size` 'normal' is the Slider's height; 'small' is skymap's compact control. Named by its row's `<label htmlFor={id}>` or by `aria-label`.
 * `disabledOptions` stay listed but cannot be picked; `aria-describedby` can say why.
 */
export type SelectProps<T extends string> = {
    readonly value: T;
    readonly options: readonly (T | SelectGroup<T>)[];
    readonly onChange: (value: T) => void;
    /** Shown instead of the option's value. */
    readonly labels?: Readonly<Record<T, string>>;
    /** Drawn before each option's label, in the picker and on the closed control. */
    readonly icons?: Readonly<Record<T, ReactNode>>;
    /** Icons in the picker only: the closed control stays as wide as its names. */
    readonly pickerOnlyIcons?: boolean;
    readonly disabledOptions?: readonly T[];
    readonly size?: 'normal' | 'small';
    /** Fill the container's inline size instead of sizing to the longest option; may shrink below it. */
    readonly fill?: boolean;
    readonly id?: string;
    readonly 'aria-label'?: string;
    readonly 'aria-describedby'?: string;
};

function Select<T extends string>({
    value,
    options,
    onChange,
    labels,
    icons,
    pickerOnlyIcons = false,
    disabledOptions,
    size = 'normal',
    fill = false,
    id,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
}: SelectProps<T>): ReactNode {
    const selectRef = useRef<HTMLSelectElement>(null);
    const [button, setButton] = useState<HTMLButtonElement | null>(null);
    const [iconSlots, setIconSlots] = useState<readonly HTMLElement[]>([]);
    const hasIcons = icons !== undefined;
    // `select.options` and the sizers walk this order: groups flattened in place.
    const flat = options.flatMap((entry) => (typeof entry === 'string' ? [entry] : entry.options));
    // By content: a caller mapping its options inline passes a new array each render.
    const optionsKey = JSON.stringify(options);

    useLayoutEffect(() => {
        const select = selectRef.current;
        if (!select) return;
        const created = document.createElement('button');
        select.prepend(created);
        const slots = hasIcons
            ? Array.from(select.options, (option) => {
                  const slot = document.createElement('span');
                  option.prepend(slot);
                  return slot;
              })
            : [];
        setButton(created);
        setIconSlots(slots);
        return () => {
            created.remove();
            for (const slot of slots) slot.remove();
        };
    }, [optionsKey, hasIcons]);

    const content = (option: T): ReactNode => (
        <>
            {icons && !pickerOnlyIcons && <span className={styles.icon}>{icons[option]}</span>}
            <span className={styles.label}>{labels?.[option] ?? option}</span>
        </>
    );

    const optionElement = (value: T): ReactNode => (
        <option
            key={value}
            value={value}
            className={styles.option}
            disabled={disabledOptions?.includes(value)}
        >
            {labels?.[value] ?? value}
        </option>
    );

    return (
        <>
            <select
                ref={selectRef}
                id={id}
                className={cx(styles.root, styles[size], fill && styles.fill)}
                value={value}
                aria-label={ariaLabel}
                aria-describedby={ariaDescribedBy}
                onChange={(e) => onChange(e.target.value as T)}
                // Focus sits on an option only while the picker is open: its Escape closes the
                // picker alone, not the step row or the selection listening further up.
                onKeyDown={(e) => {
                    if (e.key === 'Escape' && e.target !== e.currentTarget) e.stopPropagation();
                }}
            >
                {options.map((entry) =>
                    typeof entry === 'string' ? (
                        optionElement(entry)
                    ) : (
                        <optgroup key={entry.label} label={entry.label} className={styles.group}>
                            {entry.options.map(optionElement)}
                        </optgroup>
                    ),
                )}
            </select>
            {button &&
                createPortal(
                    <>
                        <span className={styles.face}>{content(value)}</span>
                        {!fill &&
                            flat.map((each) => (
                                <span key={each} className={styles.sizer}>
                                    {content(each)}
                                </span>
                            ))}
                    </>,
                    button,
                )}
            {icons && iconSlots.map((slot, i) => createPortal(icons[flat[i]!], slot, flat[i]))}
        </>
    );
}

export default Select;
