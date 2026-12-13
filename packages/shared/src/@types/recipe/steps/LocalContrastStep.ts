/** Base/detail local contrast on the composited image's log2 luma (display-referred): the base is the luma blurred
 * by a Gaussian of `radius` arcsec; above display luma `knee` it is compressed by `compress` (0–1), and the detail
 * around it is scaled by `detail` (1 = kept). Absent, or compress 0 with detail 1, is the identity. */
export type LocalContrastStep = {
    kind: 'localContrast';
    radius: number;
    compress: number;
    knee: number;
    detail: number;
};
