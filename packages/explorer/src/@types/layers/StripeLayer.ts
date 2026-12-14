import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/**
 * The sky layer hatching skycells that have no preview behind them.
 * It follows the coverage toggle, as the highlight does.
 */
export type StripeLayer = {
    set(skycells: Skycell[]): void;
    setVisible(visible: boolean): void;
};
