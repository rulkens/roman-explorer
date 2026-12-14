import { CLIP_SHARE_TRACE, NO_BREAK_PERCENT } from './histogram.constants';

/** The figure beside a triangle: "0 %", "<0.1 %" under CLIP_SHARE_TRACE, else one decimal; a no-break space before "%". */
export function clipShare(share: number): string {
    // Zero stays exact, so the figure and the unlit triangle say the same.
    if (share === 0) return `0${NO_BREAK_PERCENT}`;
    if (share < CLIP_SHARE_TRACE) return `<0.1${NO_BREAK_PERCENT}`;
    return `${(share * 100).toFixed(1)}${NO_BREAK_PERCENT}`;
}
