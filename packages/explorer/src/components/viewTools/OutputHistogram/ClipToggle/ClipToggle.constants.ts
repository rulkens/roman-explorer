import type { ClipSide } from '../../../../@types/overlay/histogram/ClipSide';

export const CLIP_LABELS: Record<ClipSide, string> = { shadows: 'Blacks', highlights: 'Whites' };
export const CLIP_NAMES: Record<ClipSide, string> = {
    shadows: 'Clipped blacks',
    highlights: 'Clipped whites',
};
export const CLIP_NONE = '—';

/** A right triangle in a TRIANGLE_SIZE square, its right angle at the histogram end the toggle stands for. */
export const TRIANGLE_SIZE = 12;
export const TRIANGLE_POINTS: Record<ClipSide, string> = {
    shadows: '0,0 12,12 0,12',
    highlights: '12,0 12,12 0,12',
};
