import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/**
 * The sky layer outlining the skycells in view, each in its filter count's colour.
 * `setViewRadius` takes degrees, half the view diagonal.
 */
export type OutlineLayer = {
    /** One overlay per colour; replaces what was drawn. */
    draw(skycells: Skycell[], colorOf: (s: Skycell) => string): void;
    /** Outlines hide above the radius the saga fetches for, or with the coverage toggle; `listener` fires then. */
    onHide(listener: () => void): void;
    setViewRadius(radius: number): void;
    /** The coverage toggle: off hides every outline and stops hit-testing, whatever the zoom. */
    setVisible(visible: boolean): void;
    /** Aladin hit-tests polygon strokes only, so hover and click ask which drawn skycell holds the point. */
    cellAt(ra: number | null, dec: number | null): string | null;
};
