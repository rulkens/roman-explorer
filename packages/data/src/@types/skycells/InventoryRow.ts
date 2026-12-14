/**
 * One line of `inventory.jsonl`, the MAST crawl output.
 * Only the fields the index build reads.
 * `productLevel` is '3, 4' for an L3 coadd; `s_region` is a `POLYGON ICRS ra dec …` string.
 * `exposure_start_time` is ISO UTC with no zone, 19 or 27 characters (seconds or a 7-digit fraction).
 */
export type InventoryRow = {
    fileSetName: string;
    program: number;
    program_title: string;
    productLevel: string;
    exposure_time: number;
    exposure_start_time: string;
    s_region: string;
};
