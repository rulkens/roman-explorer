import type { Skycell } from '@roman-explorer/data/skycells/Skycell'
import type { SkyEvent } from './SkyEvent'

/** The one imperative handle on the sky widget; everything else reaches Aladin through it. */
export type SkyAdapter = {
  /** One overlay per colour, so a filter count costs one overlay. Replaces earlier outlines. */
  drawOutlines(skycells: Skycell[], colorOf: (s: Skycell) => string): void
  setHighlight(skycells: Skycell[]): void
  subscribe(listener: (e: SkyEvent) => void): () => void
}
