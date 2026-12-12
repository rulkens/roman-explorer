import type { AreaMessageKind } from '../../@types/selection/AreaMessageKind';
export const AREA_MESSAGES: Record<AreaMessageKind, string> = {
    loading: 'Loading skycells…',
    error: 'Could not load skycells for this area',
    tooWide: 'Too many skycells here; draw a smaller box',
    empty: 'No Roman skycells here',
};
export const PANEL_LABEL = 'Selected area';
export const NO_SELECTION_HEADING = 'Selection';
export const SHIFT_HINT = 'Shift-drag selects a new area · Shift-click adds or removes a skycell';
export const programsText = (ids: number[]) => `Program ${ids.join(', ')} · `;
export const EXPOSURE_UNIT = '/filter';
export const skycellsHeading = (count: number) =>
    `${count} ${count === 1 ? 'skycell' : 'skycells'}`;
export const CLOSE_LABEL = 'Close';
export const CHANNEL_LABELS = { r: 'Red', g: 'Green', b: 'Blue' } as const;
export const OPACITY_LABEL = 'Opacity';
