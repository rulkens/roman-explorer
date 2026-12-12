import type { Skycell } from '@roman-explorer/data/skycells/Skycell'
import type { Selection } from '../../@types/selection/Selection'
import type { SkycellIndex } from '../../@types/skycells/SkycellIndex'
import { selectSkycellsInPolygon } from './selectSkycellsInPolygon'

export function resolveSelection(selection: Selection, index: SkycellIndex | null): Skycell[] {
  if (!index) return []
  if (selection.kind === 'skycell') {
    const cell = index.byName.get(selection.name)
    return cell ? [cell] : []
  }
  if (selection.kind === 'area') return selectSkycellsInPolygon(index.list, selection.polygon)
  return []
}
