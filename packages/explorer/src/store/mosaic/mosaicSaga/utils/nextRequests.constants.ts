/**
 * 2 + 4 fills the browser's 6 connections per origin, so neither lane starves the other (spec).
 * In dev the progress stream holds one of the six, so one request waits in the browser's pool.
 */
export const MANIFESTS_IN_FLIGHT = 2;
export const CHUNKS_IN_FLIGHT = 4;
