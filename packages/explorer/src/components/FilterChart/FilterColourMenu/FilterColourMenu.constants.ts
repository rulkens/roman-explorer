import type { MixPick } from '../../../@types/color/MixPick';
import type { PaletteEntry } from '../../../@types/color/PaletteEntry';
import { cssRgb } from '../../../utils/color/cssRgb';
import { samePick } from '../../../utils/color/samePick';

export const MIX_PALETTE: PaletteEntry[] = [
    { label: 'Red', color: [1, 0, 0] },
    { label: 'Yellow', color: [1, 1, 0] },
    { label: 'Green', color: [0, 1, 0] },
    { label: 'Cyan', color: [0, 1, 1] },
    { label: 'Blue', color: [0, 0, 1] },
    { label: 'Magenta', color: [1, 0, 1] },
];
export const FILTER_COLOUR_AUTO = 'Auto';
export const FILTER_COLOUR_OFF = 'Off';
export const FILTER_COLOUR_SELECTED_MARK = '✓';
export const filterColourMenuLabel = (filter: string) => `${filter} colour`;

/** The menu's options, in order. */
export const FILTER_COLOUR_PICKS: MixPick[] = ['auto', 'off', ...MIX_PALETTE.map((e) => e.color)];

/** A colour outside the palette (none today) falls back to its CSS value. */
export const filterColourPickName = (pick: MixPick) =>
    pick === 'auto'
        ? FILTER_COLOUR_AUTO
        : pick === 'off'
          ? FILTER_COLOUR_OFF
          : (MIX_PALETTE.find((e) => samePick(e.color, pick))?.label ?? cssRgb(pick));
