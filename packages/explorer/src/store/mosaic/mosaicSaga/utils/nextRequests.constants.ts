/**
 * 2 + 4 fills the browser's 6 connections per origin; in dev the progress stream holds one, so one request queues.
 */
export const MANIFESTS_IN_FLIGHT = 2;
export const CHUNKS_IN_FLIGHT = 4;
