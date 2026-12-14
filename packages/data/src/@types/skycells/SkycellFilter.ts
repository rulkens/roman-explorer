/**
 * One filter's L3 coadd on a skycell: the visit its region's rule picks, else the longest exposure.
 * `exposureTime` is in seconds. `hasPreview`: its L3 sat in the level store at seed time, so a big
 * selection can draw it from our own pyramid.
 */
export type SkycellFilter = {
    filter: string;
    fileSetName: string;
    program: number;
    exposureTime: number;
    hasPreview: boolean;
};
