/** One line of `inventory.jsonl`, the MAST crawl output; only the fields the index reads. */
export type InventoryRow = {
    fileSetName: string;
    program: number;
    program_title: string;
    productLevel: string;
    exposure_time: number;
    s_region: string;
};
