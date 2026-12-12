/**
 * shot: screenshot of the running explorer (`npm run shot -- [ra=…&dec=…&fov=…]`).
 *
 * stdout carries the one absolute path written; everything else goes to stderr. It waits for
 * `window.__romanExplorer.isSettled()` (sky ready, view skycells in, coverage drawn), then a
 * short grace for Aladin's backdrop tiles. Exit 1 if it did not settle or errored.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { AutomationWindow } from '../../packages/explorer/src/@types/automation/AutomationWindow';
import { assertGpu, launchGpuChromium } from './launchGpuChromium';
import { parseShotArgs } from './parseShotArgs';
import { JPEG_QUALITY, TILE_GRACE_MS } from './shot.constants';
import { shotOutName } from './shotOutName';

async function main(): Promise<void> {
    const options = parseShotArgs(process.argv.slice(2));
    const browser = await launchGpuChromium();
    try {
        const page = await browser.newPage({
            viewport: { width: options.width, height: options.height },
            deviceScaleFactor: options.dpr,
        });
        page.on('pageerror', (e) => console.error(`shot: page error: ${e.message}`));
        page.on('console', (m) => m.type() === 'error' && console.error(`shot: page ${m.text()}`));
        await assertGpu(page);
        await page.goto(`${options.url}/${options.hash && `#${options.hash}`}`);
        await page
            .waitForFunction(
                () => (window as AutomationWindow).__romanExplorer?.isSettled() === true,
                undefined,
                { timeout: options.timeoutMs },
            )
            .catch(() => {
                throw new Error(`did not settle within ${options.timeoutMs / 1000} s`);
            });
        await page.waitForTimeout(TILE_GRACE_MS);
        const image = await page.screenshot(
            options.format === 'png' ? { type: 'png' } : { type: 'jpeg', quality: JPEG_QUALITY },
        );
        const path = resolve(shotOutName(options, new Date()));
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, image);
        process.stdout.write(`${path}\n`);
    } finally {
        await browser.close();
    }
}

main().catch((err: unknown) => {
    console.error(`shot: ${err instanceof Error ? err.message : err}`);
    process.exit(1);
});
