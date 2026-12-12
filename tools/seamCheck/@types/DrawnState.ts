/** Whether the view is fully drawn yet, and the level each coadd draws by fileSetName (inferred from fetched chunks). */
export type DrawnState = { drawn: boolean; detail: string; levels: Record<string, number> };
