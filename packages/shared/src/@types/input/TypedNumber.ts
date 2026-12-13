/**
 * Text typed in a number box, read as a number.
 * 'incomplete' is a half-typed one (`-`, `1e`, empty); 'invalid' is not a number at all.
 */
export type TypedNumber = number | 'incomplete' | 'invalid';
