import type { Program } from '@roman-explorer/data/@types/programs/Program';

/**
 * A program as the index lists it: its record and, when a note exists, the note's plain-words target.
 * `target` leads the row; without one the program's title does.
 */
export type ProgramListing = { program: Program; target: string | null };
