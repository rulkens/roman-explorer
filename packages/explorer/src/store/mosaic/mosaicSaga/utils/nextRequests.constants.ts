/**
 * Lane slots, not sockets: a request waiting out a 202 between polls holds no connection. Manifests the plan
 * builds have a lane of their own, sized to the server's BUILD_LIMIT (`nextRequests`).
 */
export const MANIFESTS_IN_FLIGHT = 2;
export const CHUNKS_IN_FLIGHT = 4;
