import type { AladinInstance } from 'aladin-lite';
import type { SkyEvent } from '../../@types/sky/SkyEvent';

/** Turns pointer moves and clicks into hover and click events naming the skycell under the pointer. */
export function watchPointer(
    host: HTMLElement,
    aladin: AladinInstance,
    cellAt: (ra: number | null, dec: number | null) => string | null,
    emit: (e: SkyEvent) => void,
): { clearHover(): void } {
    const cursorTarget = host.querySelector<HTMLElement>('.aladin-catalogCanvas') ?? host;
    let hovered: string | null = null;
    let shift = false;
    // Aladin resets the cursor itself after drags and moves, so the cursor follows our state, not the other way round.
    const applyCursor = () => {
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
        if (!isDragging) emit({ kind: 'click', skycell: cellAt(ra, dec), additive: shift });
    });
    return { clearHover: () => setHovered(null) };
}
