/**
 * gpu-check: the overlay's WGSL on the real GPU (`npm run gpu-check -- --url http://[::1]:<port>`).
 *
 * Shaders run only on a GPU, so this is their test: headless GPU Chromium opens the running explorer and
 * imports `page/nanBilinearCheck.ts` through Vite's `/@fs/`, which draws with the real accumulate shader and
 * reads the result back. Prints the adapter and PASS/FAIL per check; exit 1 on a failure or a software adapter.
 */
import { fileURLToPath } from 'node:url';
import { APP_TITLE, DEFAULT_URL, SOFTWARE_RENDERER } from '../shot/shot.constants';
import { launchGpuChromium } from '../shot/launchGpuChromium';
import type { GpuCheckResult } from './@types/GpuCheckResult';
import { USAGE } from './gpuCheck.constants';

async function main(): Promise<void> {
    const [flag, value] = process.argv.slice(2);
    if (flag !== undefined && (flag !== '--url' || value === undefined)) throw new Error(USAGE);
    const url = (value ?? DEFAULT_URL).replace(/\/$/, '');
    const browser = await launchGpuChromium();
    try {
        const page = await browser.newPage();
        page.on('pageerror', (e) => console.error(`gpu-check: page error: ${e.message}`));
        await page.goto(`${url}/`);
        const title = await page.title();
        if (title !== APP_TITLE)
            throw new Error(`${url} is '${title}', not ${APP_TITLE}\n${USAGE}`);

        const adapter = await page.evaluate(async () => {
            const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
            if (!a) return null;
            const { vendor, architecture, device, description, isFallbackAdapter } = a.info;
            return { vendor, architecture, device, description, isFallbackAdapter };
        });
        console.log(`adapter: ${JSON.stringify(adapter)}`);
        const name = adapter && `${adapter.vendor} ${adapter.architecture} ${adapter.description}`;
        if (!adapter || adapter.isFallbackAdapter || SOFTWARE_RENDERER.test(name ?? '')) {
            throw new Error('no hardware WebGPU adapter: a software-drawn check proves nothing');
        }

        const module = `/@fs${fileURLToPath(new URL('./page/nanBilinearCheck.ts', import.meta.url))}`;
        const results: GpuCheckResult[] = await page.evaluate(async (path) => {
            const { nanBilinearCheck } = await import(/* @vite-ignore */ path);
            return nanBilinearCheck();
        }, module);
        for (const r of results) console.log(`${r.name} ${r.pass ? 'PASS' : 'FAIL'}  ${r.detail}`);
        if (results.some((r) => !r.pass)) process.exitCode = 1;
    } finally {
        await browser.close();
    }
}

main().catch((err: unknown) => {
    console.error(`gpu-check: ${err instanceof Error ? err.message : err}`);
    process.exit(1);
});
