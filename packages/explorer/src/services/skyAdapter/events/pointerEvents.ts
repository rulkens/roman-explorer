import type { AladinInstance } from 'aladin-lite';
import type { SkyEvent } from '../../../@types/sky/SkyEvent';
import type { PointerControls } from '../../../@types/sky/PointerControls';
import { CANVAS_SELECTOR } from './areaSelect.constants';

/** Turns pointer moves and clicks into hover and click events naming the skycell under the pointer. */
export function watchPointer(
    host: HTMLElement,
    aladin: AladinInstance,
    cellAt: (ra: number | null, dec: number | null) => string | null,
    emit: (e: SkyEvent) => void,
): PointerControls {
    const cursorTarget = host.querySelector<HTMLElement>(CANVAS_SELECTOR) ?? host;
    let hovered: string | null = null;
    let shift = false;
    let pressed = false;
    let clickSwallowed = false;
    // Aladin resets the cursor itself after drags and moves, so the cursor follows our state, not the other way round.
    // A held button means a gesture owns the cursor; changing it mid-drag would disagree with what the drag does.
    const applyCursor = () => {
        if (pressed) return;
        cursorTarget.style.cursor = shift ? 'crosshair' : hovered ? 'pointer' : '';
    };
    const setShift = (held: boolean) => {
        if (held === shift) return;
        shift = held;
        applyCursor();
    };
    const setHovered = (name: string | null) => {
        if (name === hovered) return;
        hovered = name;
        applyCursor();
        emit({ kind: 'hover', skycell: name });
    };
    // Aladin's click callback carries no DOM event, so Shift is read off the host's own pointer events.
    // Shift also shows a crosshair, the sign that a drag draws a box; blur covers a keyup lost to another window.
    host.addEventListener('pointerdown', () => {
        pressed = true;
        clickSwallowed = false;
    });
    // Aladin resets the cursor when a drag ends, after this event; a frame later ours wins.
    window.addEventListener('pointerup', () => {
        pressed = false;
        requestAnimationFrame(applyCursor);
    });
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'click'])
        host.addEventListener(type, (e) => setShift((e as MouseEvent).shiftKey), true);
    for (const type of ['keydown', 'keyup'])
        window.addEventListener(type, (e) => setShift((e as KeyboardEvent).shiftKey));
    window.addEventListener('blur', () => setShift(false));
    // The panels are siblings of the host, so moving onto one ends the hover; Aladin sends no event for it.
    host.addEventListener('pointerleave', () => setHovered(null));
    // Aladin resets its top canvas's cursor on every move, after this callback; a frame later ours wins.
    aladin.on('mouseMove', ({ ra, dec }) => {
        setHovered(cellAt(ra, dec));
        requestAnimationFrame(() => {
            if (shift || hovered) applyCursor();
        });
    });
    aladin.on('click', ({ ra, dec, isDragging }) => {
        if (!isDragging && !clickSwallowed)
            emit({ kind: 'click', skycell: cellAt(ra, dec), additive: shift });
    });
    return {
        clearHover: () => setHovered(null),
        swallowClick: () => (clickSwallowed = true),
    };
}
