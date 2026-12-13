import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/**
 * The sky layer that outlines and fills the skycell under the pointer.
 * `set(null)` clears it.
 */
export type HoverLayer = {
    set(skycell: Skycell | null): void;
};
