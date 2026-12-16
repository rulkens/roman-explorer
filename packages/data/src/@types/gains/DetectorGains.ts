/**
 * The committed gain table: `id` names it in every manifest (`none` while empty); a key it lacks has gain 1.
 * `overdispersion` is the factor k the solve inflated every edge's error by (held-out pulls' 1.4826·MAD);
 * absent from the empty table. `id` hashes `gains` only, so k alone never changes the builds.
 */
export type DetectorGains = { id: string; overdispersion?: number; gains: Record<string, number> };
