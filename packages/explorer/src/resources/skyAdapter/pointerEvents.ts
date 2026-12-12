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
    const setHovered = (name: string | null) => {
        if (name === hovered) return;
        hovered = name;
        // Aladin resets the cursor itself after drags, so the cursor follows the hover, not the other way round.
        cursorTarget.style.cursor = name ? 'pointer' : '';
        emit({ kind: 'hover', skycell: name });
    };
    // Aladin's click callback carries no DOM event, so Shift is read off the host's own pointer events.
    let shift = false;
    for (const type of ['pointerdown', 'pointerup', 'click'])
        host.addEventListener(type, (e) => (shift = (e as MouseEvent).shiftKey), true);
    // The panels are siblings of the host, so moving onto one ends the hover; Aladin sends no event for it.
    host.addEventListener('pointerleave', () => setHovered(null));
    // Aladin resets its top canvas's cursor on every move, after this callback; a frame later ours wins.
    aladin.on('mouseMove', ({ ra, dec }) => {
        setHovered(cellAt(ra, dec));
        requestAnimationFrame(() => {
            if (hovered) cursorTarget.style.cursor = 'pointer';
        });
    });
    aladin.on('click', ({ ra, dec, isDragging }) => {
        if (!isDragging) emit({ kind: 'click', skycell: cellAt(ra, dec), additive: shift });
    });
    return { clearHover: () => setHovered(null) };
}
