import type { AreaMessageKind } from '../../@types/selection/AreaMessageKind';
export const AREA_MESSAGES: Record<AreaMessageKind, string> = {
    loading: 'Loading skycells…',
    error: 'Could not load skycells for this area',
    tooWide: 'Too many skycells here; draw a smaller box',
    empty: 'No Roman skycells here',
};
export const PANEL_LABEL = 'Selected area';
export const NO_SELECTION_HEADING = 'Selection';
export const programsText = (ids: number[]) => `Program ${ids.join(', ')} · `;
export const EXPOSURE_UNIT = '/filter';
export const skycellsHeading = (count: number) =>
    `${count} ${count === 1 ? 'skycell' : 'skycells'}`;
export const CLOSE_LABEL = 'Close';
export const MIX_EMPTY_HINT = 'Pick a filter in the chart';
export const NO_WEBGPU_TEXT = 'Colour previews need WebGPU. Open this page in Chrome or Edge.';
export const STEPS_TITLE = 'Steps';
