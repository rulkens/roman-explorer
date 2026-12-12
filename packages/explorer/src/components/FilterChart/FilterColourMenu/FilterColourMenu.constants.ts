import type { MixPick } from '../../../@types/color/MixPick';
import { MIX_PALETTE } from '../../../utils/color/color.constants';

export const FILTER_COLOUR_AUTO = 'Auto';
export const FILTER_COLOUR_OFF = 'Off';
export const FILTER_COLOUR_SELECTED_MARK = '✓';
export const filterColourMenuLabel = (filter: string) => `${filter} colour`;

/** The menu's options, in order. */
export const FILTER_COLOUR_PICKS: MixPick[] = ['auto', 'off', ...MIX_PALETTE.map((e) => e.color)];
