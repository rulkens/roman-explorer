import type { SkycellIndex } from '../@types/skycells/SkycellIndex'

let current: SkycellIndex | null = null

export function getSkycellIndex(): SkycellIndex | null {
  return current
}

export function setSkycellIndex(index: SkycellIndex): void {
  current = index
}
