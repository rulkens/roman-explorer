import type { Rgb } from '../../@types/color/Rgb';
import { toggleMember } from '../selection/click/toggleMember';
import { selectedFromRgb } from './selectedFromRgb';
import { spreadRgb } from './spreadRgb';

/**
 * Toggles a filter in the chart's selection and spreads the result back over R/G/B; past
 * three filters the inner ones drop out. Interim: it goes once the colour slice holds the
 * set itself. Null when the toggle empties the set.
 */
export function rgbAfterToggle(rgb: Rgb, filter: string): Rgb | null {
    const selected = toggleMember(selectedFromRgb(rgb), filter).sort();
    return selected.length === 0 ? null : spreadRgb(selected);
}
