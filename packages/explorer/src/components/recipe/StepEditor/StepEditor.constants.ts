export const PREPARE_HEADING = 'Prepare · fixed';
export const RENDER_HEADING = 'Render · instant';
export const RESET_STEP_LABEL = 'Reset step';
export const STEP_OFF_SUMMARY = 'off';
/** The background row says how many tile offsets the neighbours gave; the step itself holds none. */
export const backgroundSummary = (summary: string, offsets: number) =>
    `${summary} · ${offsets} ${offsets === 1 ? 'offset' : 'offsets'}`;
