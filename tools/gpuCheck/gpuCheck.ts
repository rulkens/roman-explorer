/**
 * gpu-check: the overlay's WGSL on the real GPU (`npm run gpu-check -- --url http://[::1]:<port>`).
 *
 * Shaders run only on a GPU, so this is their test: headless GPU Chromium opens the running explorer and
 * imports each of PAGE_CHECKS through Vite's `/@fs/`, which run the real shaders and read the results back.
 * Prints the adapter and PASS/FAIL per check; exit 1 on a failure or a software adapter.
 */
import { fileURLToPath } from 'node:url';
import { assertWebGpu } from '../shot/assertWebGpu';
import { APP_TITLE, DEFAULT_DPR, URL_REQUIRED } from '../shot/shot.constants';
import { launchGpuChromium } from '../shot/launchGpuChromium';
import type { GpuCheckResult } from './@types/GpuCheckResult';
import { PAGE_CHECKS, USAGE } from './gpuCheck.constants';

async function main(): Promise<void> {
    const [flag, value] = process.argv.slice(2);
    if (flag !== '--url' || value === undefined) throw new Error(`${URL_REQUIRED}\n${USAGE}`);
    const url = value.replace(/\/$/, '');
    const browser = await launchGpuChromium();
    try {
        // A retina page: the projection check's error is in device px.
        const page = await browser.newPage({ deviceScaleFactor: DEFAULT_DPR });
        page.on('pageerror', (e) => console.error(`gpu-check: page error: ${e.message}`));
        await page.goto(`${url}/`);
        const title = await page.title();
        if (title !== APP_TITLE)
            throw new Error(`${url} is '${title}', not ${APP_TITLE}\n${USAGE}`);

        await assertWebGpu(page);

        const results: GpuCheckResult[] = [];
        for (const check of PAGE_CHECKS) {
            const module = `/@fs${fileURLToPath(new URL(`./page/checks/${check}.ts`, import.meta.url))}`;
            const exported = check.slice(check.lastIndexOf('/') + 1);
            const ran: GpuCheckResult[] = await page.evaluate(
                async ([path, name]) => (await import(/* @vite-ignore */ path))[name](),
                [module, exported],
            );
            for (const r of ran)
                console.log(
                    `${r.name} ${r.skipped ? 'SKIP' : r.pass ? 'PASS' : 'FAIL'}  ${r.detail}`,
                );
            results.push(...ran);
        }
        if (results.some((r) => !r.pass)) process.exitCode = 1;
    } finally {
        await browser.close();
    }
}

main().catch((err: unknown) => {
    console.error(`gpu-check: ${err instanceof Error ? err.message : err}`);
    process.exit(1);
});
