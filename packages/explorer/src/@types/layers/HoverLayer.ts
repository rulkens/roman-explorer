import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

export type HoverLayer = {
    set(skycell: Skycell | null): void;
};
