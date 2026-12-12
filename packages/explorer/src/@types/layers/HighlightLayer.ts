import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

export type HighlightLayer = {
    set(skycells: Skycell[]): void;
    setVisible(visible: boolean): void;
};
