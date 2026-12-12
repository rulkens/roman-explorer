import type { AladinInstance, AladinPan } from 'aladin-lite';

/**
 * Aladin 3.9.5 keeps only a frame's LAST pointer move as the pending pan, so a browser that
 * delivers several moves per frame (Brave: about 2) pans a fraction of the drag (measured 0.4).
 * Moves that land before the frame applies the pan now extend it from the first move's start.
 */
export function keepPanStart(aladin: AladinInstance): void {
    let pending: AladinPan | null = null;
    Object.defineProperty(aladin.view, 'pan', {
        configurable: true,
        get: () => pending,
        set: (next: AladinPan | null) => {
            pending = next && pending ? { s1: pending.s1, s2: next.s2 } : next;
        },
    });
}
