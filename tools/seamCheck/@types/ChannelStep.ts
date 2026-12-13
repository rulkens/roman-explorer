/**
 * How far one colour channel jumps across a line, against the pixel noise around it.
 * `step` is |median(a) - median(b)| of the two pixel sets; `sigma` their pooled noise (MAD-based).
 * Both are in displayed 8-bit units; `ratio` is step / sigma, as the report prints it.
 */
export type ChannelStep = { step: number; sigma: number; ratio: number };
