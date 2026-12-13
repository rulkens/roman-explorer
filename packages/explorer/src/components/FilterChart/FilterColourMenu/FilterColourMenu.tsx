/**
 * FilterColourMenu — one filter's colour in the image, as a native `popover="auto"` listbox opened by
 * its band's button (`popoverTarget`). The popover gives one-open-at-a-time, outside-click and Escape
 * dismissal, and focus back on the band whenever it closes from inside; this file adds the listbox keys.
 */

import cx from 'classnames';
import type { CSSProperties, KeyboardEvent, ReactNode, ToggleEvent } from 'react';
import { useId, useRef } from 'react';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MixPick } from '../../../@types/color/MixPick';
import { cssRgb } from '../../../utils/color/css/cssRgb';
import { pickName } from '../../../utils/color/pickName';
import { samePick } from '../../../utils/color/samePick';
import {
    FILTER_COLOUR_AUTO,
    FILTER_COLOUR_LUMINANCE_NOTE,
    FILTER_COLOUR_OFF,
    FILTER_COLOUR_PICKS,
    FILTER_COLOUR_SELECTED_MARK,
    filterColourMenuLabel,
} from './FilterColourMenu.constants';
import styles from './FilterColourMenu.module.css';

export type FilterColourMenuProps = {
    /** The popover's id; the band's button names it in popoverTarget. */
    readonly id: string;
    readonly filter: string;
    /** The selected option. */
    readonly pick: MixPick;
    /** What Auto draws (the spread hue, or white under a colour map), shown as Auto's swatch. */
    readonly autoColour?: Vec3;
    /** The luminance step's filter: it takes no hue, so every option but Off is disabled, and the menu says why. */
    readonly luminance?: boolean;
    readonly onPick: (pick: MixPick) => void;
};

function FilterColourMenu({
    id,
    filter,
    pick,
    autoColour,
    luminance = false,
    onPick,
}: FilterColourMenuProps): ReactNode {
    const root = useRef<HTMLDivElement>(null);
    const noteId = useId();
    const items = useRef<HTMLLIElement[]>([]);
    const selected = FILTER_COLOUR_PICKS.findIndex((option) => samePick(option, pick));
    const close = () => root.current?.matches(':popover-open') && root.current.hidePopover();
    const dead = (option: MixPick) => luminance && option !== 'off';
    const choose = (option: MixPick) => {
        if (dead(option)) return;
        onPick(option);
        close();
    };

    const focusOnOpen = (event: ToggleEvent<HTMLDivElement>) => {
        if (event.newState === 'open') items.current[Math.max(selected, 0)].focus();
    };
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        // The popover closes itself on Escape; the panel's own Escape (clear the selection) must not fire.
        if (event.key === 'Escape') return event.stopPropagation();
        // -1 when the menu root itself holds focus (a click on its padding): keys then start from the selection.
        const at = items.current.indexOf(event.target as HTMLLIElement);
        const from = at < 0 ? selected : at;
        const last = FILTER_COLOUR_PICKS.length - 1;
        const moves: Record<string, number> = {
            ArrowDown: Math.min(from + 1, last),
            ArrowUp: Math.max(from - 1, 0),
            Home: 0,
            End: last,
        };
        if (event.key in moves) items.current[moves[event.key]].focus();
        else if (event.key === 'Enter' || event.key === ' ') {
            if (at >= 0) choose(FILTER_COLOUR_PICKS[at]);
        } else return;
        event.preventDefault();
    };

    return (
        <div
            ref={root}
            id={id}
            popover="auto"
            tabIndex={-1}
            className={styles.root}
            onToggle={focusOnOpen}
            onKeyDown={onKeyDown}
            // Tab leaves the menu for the next band; the menu goes with it.
            onBlur={(event) => !root.current?.contains(event.relatedTarget) && close()}
        >
            {luminance && (
                <p id={noteId} className={styles.note}>
                    {FILTER_COLOUR_LUMINANCE_NOTE}
                </p>
            )}
            <ul
                className={styles.list}
                role="listbox"
                aria-label={filterColourMenuLabel(filter)}
                aria-describedby={luminance ? noteId : undefined}
            >
                {FILTER_COLOUR_PICKS.map((option, i) => {
                    const swatch =
                        option === 'auto' ? autoColour : option === 'off' ? undefined : option;
                    return (
                        <li
                            key={pickName(option, FILTER_COLOUR_AUTO, FILTER_COLOUR_OFF)}
                            ref={(item) => {
                                if (item) items.current[i] = item;
                            }}
                            className={cx(styles.option, dead(option) && styles.disabled)}
                            role="option"
                            aria-selected={i === selected}
                            aria-disabled={dead(option) || undefined}
                            tabIndex={-1}
                            onClick={() => choose(option)}
                        >
                            <span className={styles.mark} aria-hidden="true">
                                {i === selected && FILTER_COLOUR_SELECTED_MARK}
                            </span>
                            {swatch && (
                                <span
                                    className={styles.swatch}
                                    style={{ '--swatch': cssRgb(swatch) } as CSSProperties}
                                />
                            )}
                            <span className={styles.name}>
                                {pickName(option, FILTER_COLOUR_AUTO, FILTER_COLOUR_OFF)}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export default FilterColourMenu;
