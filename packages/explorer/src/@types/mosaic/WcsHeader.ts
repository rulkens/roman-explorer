/**
 * The TAN keyword object Aladin's `A.image` takes as `wcs`. Angles are degrees; CRPIX is
 * 1-based FITS pixels with y up from the image's bottom edge; CD maps pixel offsets to
 * (east, north) tangent-plane degrees.
 */
export type WcsHeader = {
    NAXIS: 2;
    NAXIS1: number;
    NAXIS2: number;
    CTYPE1: 'RA---TAN';
    CTYPE2: 'DEC--TAN';
    CRPIX1: number;
    CRPIX2: number;
    CRVAL1: number;
    CRVAL2: number;
    CD1_1: number;
    CD1_2: number;
    CD2_1: number;
    CD2_2: number;
};
