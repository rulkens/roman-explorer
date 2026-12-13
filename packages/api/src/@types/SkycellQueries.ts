/**
 * The four SQL statements one `/api/skycells` request runs, as one D1 batch.
 * `seeded` checks the index has rows; `cells`, `coadds` and `programs` read the cells in range.
 */
export type SkycellQueries = { seeded: string; cells: string; coadds: string; programs: string };
