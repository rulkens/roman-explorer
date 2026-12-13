import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/**
 * The sky layer outlining the selected skycells.
 * `set` replaces what was drawn; `setVisible` follows the coverage toggle.
 */
export type HighlightLayer = {
    set(skycells: Skycell[]): void;
    setVisible(visible: boolean): void;
};
