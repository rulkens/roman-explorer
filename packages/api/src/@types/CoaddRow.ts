/**
 * One row of the D1 `coadd` table: the best coadd of one filter on one skycell.
 * Columns keep the migration's snake_case; `exposure_time` is in seconds.
 * `rowsToSkycells` folds it into a `SkycellFilter`.
 */
export type CoaddRow = {
    skycell: string;
    filter: string;
    file_set_name: string;
    program: number;
    exposure_time: number;
};
