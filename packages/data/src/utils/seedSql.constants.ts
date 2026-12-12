/** Rows per INSERT, well inside D1's statement size limit. */
export const INSERT_BATCH = 500;
/** Tables the seed empties, children first so no foreign key is ever dangling. */
export const TABLES_CLEARED = ['coadd', 'skycell_program', 'program', 'skycell'];
