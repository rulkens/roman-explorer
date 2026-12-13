/**
 * A coadd's file-set name split into its skycell and its filter.
 * `skycell` is the name's fourth `_` field; `filter` the last, uppercased ('F158').
 */
export type FileSetName = { skycell: string; filter: string };
