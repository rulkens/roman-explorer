import type { AladinInstance } from 'aladin-lite';
import type { SkyEvent } from '../../@types/sky/SkyEvent';

/** Turns pointer moves and clicks into hover and click events naming the skycell under the pointer. */
export function watchPointer(
    host: HTMLElement,
    aladin: AladinInstance,
    cellAt: (ra: number | null, dec: number | null) => string | null,
    emit: (e: SkyEvent) => void,
): { clearHover(): void } {
    let hovered: string | null = null;
    const setHovered = (name: string | null) => {
        if (name === hovered) return;
        hovered = name;
        emit({ kind: 'hover', skycell: name });
    };
    // Aladin's click callback carries no DOM event, so Shift is read off the host's own pointer events.
    let shift = false;
    for (const type of ['pointerdown', 'pointerup', 'click'])
        host.addEventListener(type, (e) => (shift = (e as MouseEvent).shiftKey), true);
    aladin.on('mouseMove', ({ ra, dec }) => setHovered(cellAt(ra, dec)));
    aladin.on('click', ({ ra, dec, isDragging }) => {
        if (!isDragging) emit({ kind: 'click', skycell: cellAt(ra, dec), additive: shift });
    });
    return { clearHover: () => setHovered(null) };
}
