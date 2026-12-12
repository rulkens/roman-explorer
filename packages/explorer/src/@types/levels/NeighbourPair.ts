import type { EdgeSide } from '@roman-explorer/data/@types/levels/EdgeSide';

/**
 * Two same-filter skycells that border each other, named by fileSetName.
 * `side` is the side of `a` that `b` covers.
 */
export type NeighbourPair = { a: string; b: string; side: EdgeSide };
