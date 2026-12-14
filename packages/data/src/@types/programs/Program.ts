import type { ProgramField } from './ProgramField';

/**
 * One MAST program as the programs site shows it: one generated JSON file per program.
 * Dates are `YYYY-MM-DD`; `visits` and `exposures` count L1/L2 file sets; `areaDeg2` is square degrees.
 * `pi` and `category` are null until a crawl carries those columns.
 * `fields` is largest first and empty for a program with no skycell coadds (detector-only).
 */
export type Program = {
    id: number;
    title: string;
    car: string | null;
    pi: string | null;
    category: string | null;
    elements: string[];
    firstDate: string;
    lastDate: string;
    visits: number;
    exposures: number;
    skycells: number;
    areaDeg2: number;
    fields: ProgramField[];
};
