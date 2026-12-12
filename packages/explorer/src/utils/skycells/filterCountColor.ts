import { MAX_FILTER_COUNT, OUTLINE_COLOR_BRIGHT, OUTLINE_COLOR_DIM } from './skycells.constants';

export function filterCountColor(count: number): string {
    const t = (Math.min(Math.max(count, 1), MAX_FILTER_COUNT) - 1) / (MAX_FILTER_COUNT - 1);
    const channels = OUTLINE_COLOR_DIM.map((dim, i) =>
        Math.round(dim + (OUTLINE_COLOR_BRIGHT[i] - dim) * t),
    );
    return '#' + channels.map((c) => c.toString(16).padStart(2, '0')).join('');
}
