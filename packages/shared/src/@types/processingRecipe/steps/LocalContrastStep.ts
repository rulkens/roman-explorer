/**
 * ProcessingRecipe step for base/detail local contrast on the composited image's log2 luma (display-referred).
 * The base is the luma blurred by a Gaussian of `radius` arcsec.
 * Above display luma `knee` the base is compressed by `compress` (0–1); the detail around it is scaled by `detail`
 * (1 = kept).
 * Absent, or compress 0 with detail 1, is the identity.
 */
export type LocalContrastStep = {
    kind: 'localContrast';
    radius: number;
    compress: number;
    knee: number;
    detail: number;
};
