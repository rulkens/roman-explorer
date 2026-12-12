/**
 * Placeholders for a filter with no pooled stats yet. Its layer is not `measured`, so its floats wait and its
 * preview levels itself (`previewLevels`): these values never reach the GPU, and tuning them changes nothing.
 */
export const UNMEASURED_SKY = 0;
export const UNMEASURED_SPREAD = 1;
