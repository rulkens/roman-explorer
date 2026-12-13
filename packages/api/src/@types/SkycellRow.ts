/**
 * One row of the D1 `skycell` table, as the API reads it (without `hp`).
 * `corners` is JSON text `[[ra, dec], …]` in degrees.
 */
export type SkycellRow = { name: string; corners: string };
