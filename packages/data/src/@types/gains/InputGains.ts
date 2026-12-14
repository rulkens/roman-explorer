/**
 * Each input's gain by index, and the gain keys the table lacks (each once, in input order).
 * An input whose key is missing takes gain 1.
 */
export type InputGains = { gains: number[]; missing: string[] };
