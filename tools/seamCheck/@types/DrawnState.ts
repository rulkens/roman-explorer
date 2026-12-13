/**
 * Whether the overlay has fully drawn the current view, as the seam check polls it.
 * `levels` is the level each coadd draws by fileSetName, inferred from fetched chunks; -1 for none.
 * `detail` is the human-readable line the check logs.
 */
export type DrawnState = { drawn: boolean; detail: string; levels: Record<string, number> };
