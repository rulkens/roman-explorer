import type { Skycell } from '@roman-explorer/data/skycells/Skycell'
import { describe, expect, it } from 'vitest'
import type { SkycellIndex } from '../../src/@types/skycells/SkycellIndex'
import { resolveSelection } from '../../src/utils/selection/resolveSelection'

const a: Skycell = { name: 'a', corners: [[10, 0], [10.1, 0], [10.1, 0.1], [10, 0.1]], programs: [], filters: [] }
const index: SkycellIndex = { list: [a], byName: new Map([['a', a]]) }

describe('resolveSelection', () => {
  it('resolves a name, and gives [] for an unknown name or no index', () => {
    expect(resolveSelection({ kind: 'skycell', name: 'a' }, index)).toEqual([a])
    expect(resolveSelection({ kind: 'skycell', name: 'nope' }, index)).toEqual([])
    expect(resolveSelection({ kind: 'skycell', name: 'a' }, null)).toEqual([])
    expect(resolveSelection({ kind: 'none' }, index)).toEqual([])
  })

  it('resolves an area to the skycells it overlaps', () => {
    const polygon: [number, number][] = [[9.9, -0.1], [10.2, -0.1], [10.2, 0.2], [9.9, 0.2]]
    expect(resolveSelection({ kind: 'area', polygon }, index)).toEqual([a])
  })
})
