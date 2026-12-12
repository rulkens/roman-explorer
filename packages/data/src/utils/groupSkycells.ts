import type { InventoryRow } from '../@types/skycells/InventoryRow'
import type { Skycell } from '../@types/skycells/Skycell'
import { parseFileSetName } from './parseFileSetName'
import { parseSRegion } from './parseSRegion'

const L3_PRODUCT_LEVEL = '3, 4'

/** Groups L3 coadd rows into skycells: longest exposure per filter, corners from the first row. */
export function groupSkycells(rows: InventoryRow[]): Skycell[] {
  const byName = new Map<string, Skycell>()
  for (const row of rows) {
    if (row.productLevel !== L3_PRODUCT_LEVEL) continue
    const { skycell: name, filter } = parseFileSetName(row.fileSetName)
    let cell = byName.get(name)
    if (!cell) {
      const corners = parseSRegion(row.s_region)
      if (!corners) continue
      cell = { name, corners, programs: [], filters: [] }
      byName.set(name, cell)
    }
    if (!cell.programs.some((p) => p.id === row.program)) {
      cell.programs.push({ id: row.program, title: row.program_title })
    }
    const entry = { filter, fileSetName: row.fileSetName, program: row.program, exposureTime: row.exposure_time }
    const index = cell.filters.findIndex((f) => f.filter === filter)
    if (index === -1) cell.filters.push(entry)
    else if (entry.exposureTime > cell.filters[index].exposureTime) cell.filters[index] = entry
  }
  const cells = [...byName.values()]
  for (const cell of cells) cell.filters.sort((a, b) => a.filter.localeCompare(b.filter))
  return cells.sort((a, b) => a.name.localeCompare(b.name))
}
