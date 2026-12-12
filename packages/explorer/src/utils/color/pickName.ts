import type { MixPick } from '../../@types/color/MixPick';
import { MIX_PALETTE } from './color.constants';
import { samePick } from './samePick';

/** A pick's menu label; '' for a colour outside the palette. */
export function pickName(pick: MixPick, autoLabel: string, offLabel: string): string {
    if (pick === 'auto') return autoLabel;
    if (pick === 'off') return offLabel;
    return MIX_PALETTE.find((entry) => samePick(entry.color, pick))?.label ?? '';
}
