import { expect, test } from 'vitest'
import type { InventoryRow } from '../../src/@types/skycells/InventoryRow'
import { groupSkycells } from '../../src/utils/groupSkycells'

const REGION = 'POLYGON ICRS  1 2 3 4 5 6 7 8'

function row(filter: string, overrides: Partial<InventoryRow> = {}): InventoryRow {
  return {
    fileSetName: `r01020_p_v04003001005001_142p27x59y40_${filter.toLowerCase()}`,
    program: 1,
    program_title: 'P1',
    productLevel: '3, 4',
    optical_element: filter,
    exposure_time: 100,
    s_region: REGION,
    ...overrides,
  }
}

test('groupSkycells keeps the longest exposure when visits share a skycell and filter', () => {
  const longer = row('F158', { fileSetName: 'r02_p_v2_142p27x59y40_f158', exposure_time: 300 })
  const [cell] = groupSkycells([row('F158', { exposure_time: 100 }), longer])
  expect(cell.filters).toEqual([
    { filter: 'F158', fileSetName: longer.fileSetName, program: 1, exposureTime: 300 },
  ])
})

test('groupSkycells lists each filter once, sorted by name', () => {
  const [cell] = groupSkycells([row('F158'), row('F106'), row('F158')])
  expect(cell.filters.map((f) => f.filter)).toEqual(['F106', 'F158'])
})

test('groupSkycells ignores rows that are not L3 coadds', () => {
  expect(groupSkycells([row('F158', { productLevel: '1, 2' })])).toEqual([])
})

test('groupSkycells collects distinct programs', () => {
  const [cell] = groupSkycells([
    row('F158'),
    row('F106', { program: 2, program_title: 'P2' }),
    row('F129', { program: 2, program_title: 'P2' }),
  ])
  expect(cell.programs).toEqual([
    { id: 1, title: 'P1' },
    { id: 2, title: 'P2' },
  ])
})
