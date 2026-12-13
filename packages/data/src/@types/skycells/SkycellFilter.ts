/**
 * One filter's best L3 coadd on a skycell: the longest exposure.
 * `exposureTime` is in seconds.
 */
export type SkycellFilter = {
    filter: string;
    fileSetName: string;
    program: number;
    exposureTime: number;
};
