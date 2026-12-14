/**
 * CompactInfoTip — a hover/focus label for chrome inside a frosted-glass surface.
 *
 * The tip is a manual popover, so it renders in the top layer: no `backdrop-filter`
 * ancestor re-bases it and no scrolling or clipping ancestor cuts it off. CSS anchor
 * positioning pins it to the wrapper. A disabled child still lets the wrapper reveal
 * the tip: render disabled controls WITHOUT this wrapper.
 */

import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, PointerEvent, ReactNode, SyntheticEvent } from 'react';
import cx from 'classnames';
import styles from './CompactInfoTip.module.css';

/**
 * CompactInfoTip's props: the tip's `label` and the control it labels as children.
 * `placement` puts the tip above or below the control.
 * `align` lines it up with the control's centre, start or end edge.
 */
export type CompactInfoTipProps = {
    /**
     * Tip content. A node, not a string: consumers compose multi-part tips.
     */
    readonly label: ReactNode;
    readonly placement?: 'top' | 'bottom';
    readonly align?: 'center' | 'start' | 'end';
    readonly children?: ReactNode;
};

function CompactInfoTip({
    label,
    placement = 'top',
    align = 'center',
    children,
}: CompactInfoTipProps): ReactNode {
    const tipRef = useRef<HTMLSpanElement>(null);
    // Per instance: a shared anchor name would bind every tip to the last wrapper.
    // useId returns colons, which a dashed-ident cannot hold.
    const anchorName = `--tip-${useId().replace(/[^a-zA-Z0-9-_]/g, '')}`;

    const [open, setOpen] = useState(false);

    const show = (): void => {
        if (!tipRef.current?.matches(':popover-open')) tipRef.current?.showPopover();
    };
    const hide = (): void => {
        if (tipRef.current?.matches(':popover-open')) tipRef.current.hidePopover();
    };
    // Touch shows the tip through focus (a tap focuses the control), so it stays up until the
    // next tap elsewhere blurs it; a touch pointerenter would show it on non-focusable children too.
    const onPointerEnter = (e: PointerEvent): void => {
        if (e.pointerType !== 'touch') show();
    };
    const onPointerLeave = (e: PointerEvent): void => {
        if (!e.currentTarget.matches(':focus-within')) hide();
    };
    const onBlur = (e: FocusEvent): void => {
        if (!e.currentTarget.matches(':hover')) hide();
    };
    const onToggle = (e: SyntheticEvent): void => setOpen(e.currentTarget.matches(':popover-open'));

    // An open tip takes the first Escape wherever focus is (a hovered tip has none here), so it does
    // not also clear the selection behind it: capture phase, before any other handler sees the key.
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: globalThis.KeyboardEvent): void => {
            if (e.key !== 'Escape') return;
            e.stopPropagation();
            hide();
        };
        document.addEventListener('keydown', onKeyDown, true);
        return () => document.removeEventListener('keydown', onKeyDown, true);
    }, [open]);

    return (
        <span
            className={styles.root}
            style={{ '--tip-anchor': anchorName } as CSSProperties}
            onPointerEnter={onPointerEnter}
            onPointerLeave={onPointerLeave}
            onFocus={show}
            onBlur={onBlur}
        >
            {children}
            <span
                ref={tipRef}
                popover="manual"
                onToggle={onToggle}
                role="tooltip"
                className={cx(
                    styles.tip,
                    placement === 'bottom' ? styles.bottom : styles.top,
                    styles[align],
                )}
            >
                {label}
            </span>
        </span>
    );
}

export default CompactInfoTip;
