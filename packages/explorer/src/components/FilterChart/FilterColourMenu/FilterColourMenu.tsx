/**
 * FilterColourMenu — one filter's colour in the image, as a native `popover="auto"` listbox opened by
 * its band's button (`popoverTarget`). The popover gives one-open-at-a-time, outside-click and Escape
 * dismissal, and focus back on the band whenever it closes from inside; this file adds the listbox keys.
 */

import type { CSSProperties, KeyboardEvent, ReactNode, ToggleEvent } from 'react';
import { useRef } from 'react';
import type { MixPick } from '../../../@types/color/MixPick';
import { cssRgb } from '../../../utils/color/cssRgb';
import { samePick } from '../../../utils/color/samePick';
import {
    FILTER_COLOUR_PICKS,
    FILTER_COLOUR_SELECTED_MARK,
    filterColourMenuLabel,
    filterColourPickName,
} from './FilterColourMenu.constants';
import styles from './FilterColourMenu.module.css';

export type FilterColourMenuProps = {
    /** The popover's id; the band's button names it in popoverTarget. */
    readonly id: string;
    readonly filter: string;
    /** The selected option. */
    readonly pick: MixPick;
    readonly onPick: (pick: MixPick) => void;
};

function FilterColourMenu({ id, filter, pick, onPick }: FilterColourMenuProps): ReactNode {
    const root = useRef<HTMLDivElement>(null);
    const items = useRef<HTMLLIElement[]>([]);
    const selected = FILTER_COLOUR_PICKS.findIndex((option) => samePick(option, pick));
    const close = () => root.current?.matches(':popover-open') && root.current.hidePopover();
    const choose = (option: MixPick) => {
        onPick(option);
        close();
    };

    const focusOnOpen = (event: ToggleEvent<HTMLDivElement>) => {
        if (event.newState === 'open') items.current[Math.max(selected, 0)].focus();
    };
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        // The popover closes itself on Escape; the panel's own Escape (clear the selection) must not fire.
        if (event.key === 'Escape') return event.stopPropagation();
        const at = items.current.indexOf(event.target as HTMLLIElement);
        const last = FILTER_COLOUR_PICKS.length - 1;
        const moves: Record<string, number> = {
            ArrowDown: Math.min(at + 1, last),
            ArrowUp: Math.max(at - 1, 0),
            Home: 0,
            End: last,
        };
        if (event.key in moves) items.current[moves[event.key]].focus();
        else if (event.key === 'Enter' || event.key === ' ') choose(FILTER_COLOUR_PICKS[at]);
        else return;
        event.preventDefault();
    };

    return (
        <div
            ref={root}
            id={id}
            popover="auto"
            className={styles.root}
            onToggle={focusOnOpen}
            onKeyDown={onKeyDown}
            // Tab leaves the menu for the next band; the menu goes with it.
            onBlur={(event) => !root.current?.contains(event.relatedTarget) && close()}
        >
            <ul className={styles.list} role="listbox" aria-label={filterColourMenuLabel(filter)}>
                {FILTER_COLOUR_PICKS.map((option, i) => (
                    <li
                        key={filterColourPickName(option)}
                        ref={(item) => {
                            if (item) items.current[i] = item;
                        }}
                        className={styles.option}
                        role="option"
                        aria-selected={i === selected}
                        tabIndex={-1}
                        onClick={() => choose(option)}
                    >
                        <span className={styles.mark} aria-hidden="true">
                            {i === selected && FILTER_COLOUR_SELECTED_MARK}
                        </span>
                        {typeof option !== 'string' && (
                            <span
                                className={styles.swatch}
                                style={{ '--swatch': cssRgb(option) } as CSSProperties}
                            />
                        )}
                        <span className={styles.name}>{filterColourPickName(option)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default FilterColourMenu;
