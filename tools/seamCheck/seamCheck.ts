/**
 * seam-check: the owner's seam acceptance check (`npm run seam-check -- --url http://[::1]:<port>`).
 *
 * Headless GPU Chromium opens the running explorer on a 2x2 block of fully covered skycells, selects it in three
 * filters, waits until each zoom is fully drawn and reads the overlay back: across every shared boundary the
 * step between 4 px strips' medians must stay within the pixel noise (SEAM_STEP_MAX_SIGMA), with no
 * transparent pixel on the line; chunk borders and a level switch likewise. Background off is reported too.
 * Exit 1 on any FAIL or a software adapter. Cold, the 12 coadds build first (minutes); warm, about a minute.
 */
import { mkdirSync } from 'node:fs';
import type { AutomationWindow } from '@roman-explorer/shared/@types/automation/AutomationWindow';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Page } from 'playwright';
import type { GpuCheckResult } from '../gpuCheck/@types/GpuCheckResult';
import { assertWebGpu } from '../shot/assertWebGpu';
import { launchGpuChromium } from '../shot/launchGpuChromium';
import { APP_TITLE, URL_REQUIRED } from '../shot/shot.constants';
import type { DrawnState } from './@types/DrawnState';
import type { SeamArgs } from './@types/SeamArgs';
import {
    BLOCK_VIEW,
    CROP_SIZE,
    DRAWN_POLL_MS,
    DRAWN_TIMEOUT_MS,
    PAGE_MODULE,
    RESOURCE_BUFFER,
    SEAM_DPR,
    SEAM_MODES,
    SEAM_VIEWPORT,
    SEAM_ZOOMS,
    SWITCH_ZOOM,
    USAGE,
} from './seamCheck.constants';
import type { SeamZoom } from './@types/SeamZoom';

function parseArgs(args: string[]): SeamArgs {
    const options: Record<string, string> = {};
    for (let i = 0; i < args.length; i += 2) {
        if (!['--url', '--shots'].includes(args[i]) || args[i + 1] === undefined)
            throw new Error(USAGE);
        options[args[i]] = args[i + 1];
    }
    if (options['--url'] === undefined) throw new Error(`${URL_REQUIRED}\n${USAGE}`);
    return {
        url: options['--url'].replace(/\/$/, ''),
        shots: options['--shots'] ?? null,
    };
}

/** Calls an export of the page module in the page; its result comes back as JSON. */
function inPage<T>(page: Page, name: string, ...args: unknown[]): Promise<T> {
    return page.evaluate(
        async ([path, fn, rest]) => (await import(/* @vite-ignore */ path))[fn](...rest),
        [PAGE_MODULE, name, args] as const,
    );
}

async function showZoom(page: Page, zoom: SeamZoom): Promise<GpuCheckResult> {
    await inPage(page, 'seamGoto', zoom.fovDeg);
    const started = Date.now();
    let state: DrawnState = { drawn: false, detail: 'not polled', levels: {} };
    while (Date.now() - started < DRAWN_TIMEOUT_MS) {
        await page.waitForTimeout(DRAWN_POLL_MS);
        state = await inPage<DrawnState>(page, 'seamDrawn');
        if (state.drawn) break;
    }
    const levels = [...new Set(Object.values(state.levels))];
    const inRange = levels.length === 1 && levels[0] >= zoom.minLevel && levels[0] <= zoom.maxLevel;
    console.log(
        `${zoom.name} (fov ${zoom.fovDeg}): ${state.detail}, after ${((Date.now() - started) / 1000).toFixed(0)} s`,
    );
    return {
        name: `drawn ${zoom.name}`,
        pass: state.drawn && inRange,
        detail: `levels drawn ${levels.join(',')} (wanted ${zoom.minLevel}-${zoom.maxLevel}); ${state.detail}`,
    };
}

async function main(): Promise<void> {
    const { url, shots } = parseArgs(process.argv.slice(2));
    if (shots) mkdirSync(shots, { recursive: true });
    const browser = await launchGpuChromium();
    const results: GpuCheckResult[] = [];
    const report = (rows: GpuCheckResult[]) => {
        for (const r of rows) console.log(`${r.name} ${r.pass ? 'PASS' : 'FAIL'}  ${r.detail}`);
        results.push(...rows);
    };
    try {
        const page = await browser.newPage({
            viewport: SEAM_VIEWPORT,
            deviceScaleFactor: SEAM_DPR,
        });
        page.on('pageerror', (e) => console.error(`seam-check: page error: ${e.message}`));
        await page.addInitScript(
            (size) => performance.setResourceTimingBufferSize(size),
            RESOURCE_BUFFER,
        );
        const [first] = SEAM_ZOOMS;
        await page.goto(`${url}/#${BLOCK_VIEW}&fov=${first.fovDeg}`);
        if ((await page.title()) !== APP_TITLE)
            throw new Error(`${url} is not ${APP_TITLE}\n${USAGE}`);
        await assertWebGpu(page);
        await page.waitForFunction(() => (window as AutomationWindow).__romanExplorer?.isSettled());
        console.log(await inPage<string>(page, 'seamSetup'));

        // Modes run inside each zoom: back at a coarser zoom, chunks fetched at a finer one make the drawn level ambiguous.
        const measure = async (zoom: SeamZoom) => {
            for (const mode of SEAM_MODES) {
                const label = `${mode.name}:${zoom.name}`;
                await inPage(page, 'seamMode', mode);
                // The switch zoom's own lines are not rows: it is measured for the level-switch regions only.
                const rows = await inPage<GpuCheckResult[]>(page, 'seamMeasure', label, true);
                if (zoom === SWITCH_ZOOM) continue;
                report(rows);
                if (shots) await shoot(page, shots, label, 'on');
                await inPage(page, 'seamBackground', false);
                report(await inPage(page, 'seamMeasure', label, false));
                if (shots) await shoot(page, shots, label, 'off');
                await inPage(page, 'seamBackground', true);
            }
        };
        for (const zoom of SEAM_ZOOMS) {
            report([await showZoom(page, zoom)]);
            await measure(zoom);
        }
        console.log(`offsets (MJy/sr): ${JSON.stringify(await inPage(page, 'drawnOffsets'))}`);
        report([await showZoom(page, SWITCH_ZOOM)]);
        await measure(SWITCH_ZOOM);
        for (const mode of SEAM_MODES)
            report(
                await inPage(page, 'seamLevelSwitch', `${mode.name}:fine`, `${mode.name}:switch`),
            );
    } finally {
        await browser.close();
    }
    // A mode's rows carry its name; the drawn rows are shared, so every mode counts them.
    const tally = SEAM_MODES.map(({ name }) => {
        const rows = results.filter(
            (r) => r.name.startsWith('drawn') || r.name.includes(`${name}:`),
        );
        return `${name} ${rows.filter((r) => r.pass).length}/${rows.length}`;
    });
    const failed = results.filter((r) => !r.pass);
    console.log(`${tally.join(', ')}; ${results.length - failed.length}/${results.length} PASS`);
    if (failed.length) process.exitCode = 1;
}

/** The whole view, and a 1:1 crop around the visible middle of each shared boundary. */
async function shoot(page: Page, dir: string, zoom: string, background: string): Promise<void> {
    await page.screenshot({ path: `${dir}/seam-${zoom}-bg-${background}.png` });
    const mids = await inPage<(Vec2 | null)[]>(page, 'seamMidpoints');
    for (const [k, mid] of mids.entries()) {
        if (!mid) continue;
        const [w, h] = CROP_SIZE;
        const clip = {
            x: Math.max(0, mid[0] - w / 2),
            y: Math.max(0, mid[1] - h / 2),
            width: w,
            height: h,
        };
        await page.screenshot({ path: `${dir}/seam-${zoom}-bg-${background}-b${k}.png`, clip });
    }
}

main().catch((err: unknown) => {
    console.error(`seam-check: ${err instanceof Error ? err.message : err}`);
    process.exit(1);
});
