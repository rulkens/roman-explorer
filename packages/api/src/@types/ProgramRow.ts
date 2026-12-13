/**
 * One observing program on a skycell: a `program` row joined to its `skycell_program` link.
 * `skycell` comes from the link; `id` and `title` from the program.
 */
export type ProgramRow = { skycell: string; id: number; title: string };
