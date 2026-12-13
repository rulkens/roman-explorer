/**
 * One line of `inventory.jsonl`, the MAST crawl output.
 * Only the fields the index build reads.
 * `productLevel` is '3, 4' for an L3 coadd; `s_region` is a `POLYGON ICRS ra dec …` string.
 */
export type InventoryRow = {
    fileSetName: string;
    program: number;
    program_title: string;
    productLevel: string;
    exposure_time: number;
    s_region: string;
};
