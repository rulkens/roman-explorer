/**
 * Writes one Program JSON per MAST program into the website's content folder, from the local
 * inventory (gitignored, so the output is committed; see packages/website/README.md).
 * Every `.json` there is rewritten; the `.mdx` notes are left alone.
 */
import { createReadStream } from 'node:fs';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import type { InventoryRow } from './@types/skycells/InventoryRow';
import { INVENTORY } from './buildIndex.constants';
import { PROGRAM_FILE_EXTENSION, PROGRAMS_DIR } from './buildPrograms.constants';
import { buildProgram } from './utils/programs/buildProgram';

const byProgram = new Map<number, InventoryRow[]>();
for await (const line of createInterface({ input: createReadStream(INVENTORY) })) {
    if (!line.trim()) continue;
    let row: InventoryRow;
    try {
        row = JSON.parse(line);
    } catch {
        continue; // the running crawl may leave a half-written last line
    }
    const rows = byProgram.get(row.program);
    if (rows) rows.push(row);
    else byProgram.set(row.program, [row]);
}

await mkdir(PROGRAMS_DIR, { recursive: true });
for (const name of await readdir(PROGRAMS_DIR))
    if (name.endsWith(PROGRAM_FILE_EXTENSION)) await rm(new URL(name, PROGRAMS_DIR));

let withFields = 0;
let largest = 0;
for (const [id, rows] of byProgram) {
    const program = buildProgram(id, rows);
    const json = `${JSON.stringify(program, null, 2)}\n`;
    await writeFile(new URL(`${id}${PROGRAM_FILE_EXTENSION}`, PROGRAMS_DIR), json);
    if (program.fields.length > 0) withFields++;
    largest = Math.max(largest, json.length);
}
console.log(`programs: ${byProgram.size} (${withFields} with fields)`);
console.log(`largest file: ${(largest / 1e3).toFixed(1)} KB`);
