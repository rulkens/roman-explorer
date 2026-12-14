import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import type { InventoryRow } from './@types/skycells/InventoryRow';

/** Reads the crawl's JSONL inventory; `skipped` counts the lines that did not parse. */
export async function readInventory(file: URL) {
    const rows: InventoryRow[] = [];
    let skipped = 0;
    for await (const line of createInterface({ input: createReadStream(file) })) {
        if (!line.trim()) continue;
        try {
            rows.push(JSON.parse(line));
        } catch {
            skipped++; // the running crawl may leave a half-written last line
        }
    }
    return { rows, skipped };
}
