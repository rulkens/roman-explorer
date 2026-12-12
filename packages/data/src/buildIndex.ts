import { createReadStream } from 'node:fs'
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import type { InventoryRow } from './@types/skycells/InventoryRow'
import { groupSkycells } from './utils/groupSkycells'
import { parseSRegion } from './utils/parseSRegion'

const INVENTORY = new URL('../mast/inventory.jsonl', import.meta.url)
const OUTPUT = new URL('../../explorer/public/data/skycells.json', import.meta.url)

const rows: InventoryRow[] = []
let skipped = 0
for await (const line of createInterface({ input: createReadStream(INVENTORY) })) {
  if (!line.trim()) continue
  let row: InventoryRow
  try {
    row = JSON.parse(line)
  } catch {
    skipped++ // the running crawl may leave a half-written last line
    continue
  }
  if (row.productLevel === '3, 4' && !parseSRegion(row.s_region)) skipped++
  rows.push(row)
}

const skycells = groupSkycells(rows)
await mkdir(new URL('./', OUTPUT), { recursive: true })
await writeFile(OUTPUT, JSON.stringify(skycells))

const pairs = skycells.reduce((sum, cell) => sum + cell.filters.length, 0)
const { size } = await stat(OUTPUT)
console.log(`skycells: ${skycells.length}`)
console.log(`skycell-filter pairs: ${pairs}`)
console.log(`file size: ${(size / 1e6).toFixed(1)} MB`)
console.log(`rows skipped (unparsable): ${skipped}`)
