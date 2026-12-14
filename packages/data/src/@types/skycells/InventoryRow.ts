/**
 * One line of `inventory.jsonl`, the MAST crawl output.
 * Only the fields the index and programs builds read.
 * `productLevel` is '3, 4' for an L3 coadd; `s_region` is a `POLYGON ICRS ra dec …` string.
 * `exposure_start_time` is ISO UTC with no zone, 19 or 27 characters (seconds or a 7-digit fraction).
 * The PI and category columns joined the crawl after 2026-12-12, so older inventories lack them.
 */
export type InventoryRow = {
    fileSetName: string;
    program: number;
    program_title: string;
    productLevel: string;
    optical_element: string;
    exposure_time: number;
    exposure_start_time: string;
    s_region: string;
    investigator_name?: string;
    program_category?: string;
    program_subcategory?: string;
};
