import { execFileSync } from 'node:child_process';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { COVERAGE_ORDER } from './skycells.constants';
import { INVENTORY, MOC, REGIONS, SEED } from './buildIndex.constants';
import { readInventory } from './readInventory';
import { GIT_COMMON_DIR_ARGS } from './devServer/levels/levels.constants';
import { levelsCacheRoot } from './devServer/levels/levelsCacheRoot';
import { createLevelStore } from './devServer/levels/levelStore';
import { PREVIEW_FINEST_LEVEL } from './utils/levels/levels.constants';
import { coverageMocs } from './utils/coverage/coverageMocs';
import { pixelFilterCounts } from './utils/coverage/pixelFilterCounts';
import { skycellPixels } from './utils/coverage/skycellPixels';
import { groupSkycells } from './utils/skycells/groupSkycells';
import { parseRegions } from './utils/skycells/parseRegions';
import { seedSql } from './utils/seedSql/seedSql';

const regions = parseRegions(JSON.parse(await readFile(REGIONS, 'utf8')));
const { rows, skipped } = await readInventory(INVENTORY);
// has_preview records what the shared level cache holds now: run build-previews first.
const root = levelsCacheRoot(execFileSync('git', GIT_COMMON_DIR_ARGS, { encoding: 'utf8' }).trim());
const previewed = await createLevelStore(root).coaddsWithLevel(PREVIEW_FINEST_LEVEL);
const { skycells, dropped } = groupSkycells(rows, regions, previewed);
await mkdir(new URL('./', SEED), { recursive: true });
await writeFile(SEED, seedSql(skycells));
await mkdir(new URL('./', MOC), { recursive: true });
const counts = pixelFilterCounts(
    skycells.map((cell) => ({
        pixels: skycellPixels(cell.corners, COVERAGE_ORDER),
        filters: cell.filters.map((f) => f.filter),
    })),
);
const mocs = coverageMocs(counts, COVERAGE_ORDER);
await writeFile(MOC, JSON.stringify(mocs));

const pairs = skycells.reduce((sum, cell) => sum + cell.filters.length, 0);
console.log(`skycells: ${skycells.length}`);
console.log(`skycell-filter pairs: ${pairs}`);
console.log(
    `previewed pairs: ${skycells.reduce((sum, cell) => sum + cell.filters.filter((f) => f.hasPreview).length, 0)}`,
);
console.log(`rows skipped (unparsable): ${skipped + dropped}`);
console.log(`seed size: ${((await stat(SEED)).size / 1e6).toFixed(1)} MB`);
console.log(`coverage pixels (order ${COVERAGE_ORDER}): ${counts.size}`);
for (const [count, moc] of Object.entries(mocs)) {
    console.log(
        `  ${count} filters: ${Object.values(moc).reduce((n, cells) => n + cells.length, 0)} MOC cells`,
    );
}
console.log(`MOC size: ${((await stat(MOC)).size / 1e6).toFixed(2)} MB`);
