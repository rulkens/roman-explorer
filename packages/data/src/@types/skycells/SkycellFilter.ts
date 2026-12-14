/**
 * One filter's L3 coadd on a skycell: the visit its region's rule picks, else the longest exposure.
 * `exposureTime` is in seconds.
 */
export type SkycellFilter = {
    filter: string;
    fileSetName: string;
    program: number;
    exposureTime: number;
};
