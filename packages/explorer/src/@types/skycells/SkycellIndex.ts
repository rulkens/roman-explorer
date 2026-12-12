import type { Skycell } from '@roman-explorer/data/skycells/Skycell'

/** The loaded skycell catalogue: a Resource held in `resources/skycellIndex`, never in the store. */
export type SkycellIndex = { list: Skycell[]; byName: Map<string, Skycell> }
