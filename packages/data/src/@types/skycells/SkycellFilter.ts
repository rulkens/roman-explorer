/** One filter's best L3 coadd on a skycell; `exposureTime` is in seconds. */
export type SkycellFilter = {
    filter: string;
    fileSetName: string;
    program: number;
    exposureTime: number;
};
