import type { AladinInstance, AladinSelection } from 'aladin-lite';
import type { SkyEvent } from '../../@types/sky/SkyEvent';
import { isClickSized } from '../../utils/sky/isClickSized';
import { sampleRectEdges } from '../../utils/sky/sampleRectEdges';
import { CANVAS_SELECTOR, EDGE_SAMPLES_PER_SIDE, MIN_BOX_PX } from './areaSelect.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

// pix2world throws or returns nothing off the projection, depending on the path taken.
function worldAt(aladin: AladinInstance, x: number, y: number): Vec2 | null {
    try {
        return aladin.pix2world(x, y) ?? null;
    } catch {
        return null;
    }
}

/** Aladin's selector shows the reticle again whenever it finishes or is cancelled; this sky never wants one. */
const hideReticle = (aladin: AladinInstance) => aladin.showReticle(false);

/**
 * Shift-drag draws a box. A capture-phase pointerdown (which precedes Aladin's own mousedown) puts
 * Aladin into its rect selector for that one gesture, so the same mousedown starts the box.
 */
export function watchAreaSelect(
    host: HTMLElement,
    aladin: AladinInstance,
    emit: (e: SkyEvent) => void,
    {
        clearHover,
        onTap,
        swallowClick,
    }: { clearHover(): void; onTap(ra: number, dec: number): void; swallowClick(): void },
): void {
    let selecting = false;
    let cancelled = false;

    function finish(rect: AladinSelection) {
        selecting = false;
        // The selector re-shows the reticle right after this callback returns.
        queueMicrotask(() => hideReticle(aladin));
        if (isClickSized(rect, MIN_BOX_PX)) {
            // A wobbling click counts as a drag to Aladin, so its own click event never comes.
            const point = worldAt(aladin, rect.x, rect.y);
            if (point) onTap(...point);
            return;
        }
        const polygon = sampleRectEdges(
            rect,
            (x, y) => worldAt(aladin, x, y),
            EDGE_SAMPLES_PER_SIDE,
        );
        if (polygon) emit({ kind: 'area', polygon });
    }

    function leaveSelector() {
        selecting = false;
        aladin.fire('default');
        hideReticle(aladin);
    }

    host.addEventListener(
        'pointerdown',
        (e) => {
            // Each press starts a fresh gesture, so an Esc never outlives the drag it cancelled.
            selecting = false;
            cancelled = false;
            // Only the sky arms the selector: on the CDS logo it would be left waiting for a start point.
            const target = e.target as Element;
            if (!e.shiftKey || e.button !== 0 || !target.matches(CANVAS_SELECTOR)) return;
            selecting = true;
            // Aladin ends a box when the pointer leaves the canvas; capture keeps it on the canvas over the panels.
            target.setPointerCapture(e.pointerId);
            // Aladin sends no mouse moves while selecting, so a hover would stay painted.
            clearHover();
            aladin.fire('selectstart', { mode: 'rect', callback: finish });
        },
        true,
    );
    // After a drawn box Aladin leaves the selector itself; a press that never moved leaves it on.
    const release = () =>
        setTimeout(() => {
            if (selecting) leaveSelector();
            cancelled = false;
        });
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    // A mouseup that never arrives would leave the box following the pointer until the next click.
    window.addEventListener('blur', () => selecting && leaveSelector());

    // Capture phase on window runs before the Esc handler that clears the selection, which must not
    // fire for a keypress that only cancelled a drag.
    window.addEventListener(
        'keydown',
        (e) => {
            if (e.key !== 'Escape' || !selecting) return;
            e.stopPropagation();
            cancelled = true;
            // The release that ends this drag is not a click on a skycell.
            swallowClick();
            leaveSelector();
        },
        true,
    );
    // Once cancelled, the rest of the drag must not pan the sky.
    host.addEventListener(
        'mousemove',
        (e) => {
            if (cancelled && e.buttons) e.stopPropagation();
        },
        true,
    );
}
