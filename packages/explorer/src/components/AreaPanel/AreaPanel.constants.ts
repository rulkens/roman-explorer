import type { AreaMessageKind } from '../../@types/selection/AreaMessageKind';
export const AREA_MESSAGES: Record<AreaMessageKind, string> = {
    loading: 'Loading skycells…',
    error: 'Could not load skycells for this area',
    tooWide: 'Too many skycells here; draw a smaller box',
    empty: 'No Roman skycells here',
};
export const NO_SELECTION_HEADING = 'Selection';
export const selectedAreaHeading = (skycellCount: number) => `Selected area (${skycellCount})`;
export const MIX_EMPTY_HINT = 'Pick a filter in the chart';
export const NO_WEBGPU_TEXT = 'Colour previews need WebGPU. Open this page in Chrome or Edge.';
