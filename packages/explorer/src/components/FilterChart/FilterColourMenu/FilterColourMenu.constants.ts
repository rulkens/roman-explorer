import type { MixPick } from '../../../@types/color/MixPick';
import { MIX_PALETTE } from '../../../utils/color/color.constants';

export const FILTER_COLOUR_AUTO = 'Auto';
export const FILTER_COLOUR_OFF = 'Off';
export const FILTER_COLOUR_SELECTED_MARK = '✓';
/** Why a luminance filter's hues are dead: the luminance step takes it, without a colour. */
export const FILTER_COLOUR_LUMINANCE_NOTE = 'Used as luminance';
/** Why every band's hues are dead under a colour map. */
export const FILTER_COLOUR_MAP_NOTE = 'A colour map colours by brightness';
export const filterColourMenuLabel = (filter: string) => `${filter} colour`;

/** The menu's options, in order. */
export const FILTER_COLOUR_PICKS: MixPick[] = ['auto', 'off', ...MIX_PALETTE.map((e) => e.color)];
