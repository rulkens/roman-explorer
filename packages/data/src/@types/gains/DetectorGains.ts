/**
 * The committed gain table: `id` names it in every manifest (`none` while empty); a key it lacks has gain 1.
 */
export type DetectorGains = { id: string; gains: Record<string, number> };
