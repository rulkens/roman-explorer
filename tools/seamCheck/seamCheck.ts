/**
 * seam-check: the owner's seam acceptance check (`npm run seam-check -- --url http://[::1]:<port>`).
 *
 * Headless GPU Chromium opens the running explorer on each field (SEAM_FIELDS: a 2x2 block of fully covered
 * skycells, its filters and preset), waits until each zoom is fully drawn and reads the overlay back: across
 * every shared boundary the step left after fitting out the sky's gradient (rampStep) must stay within the
 * pixel noise (SEAM_STEP_MAX_SIGMA), with no transparent pixel on the line; chunk borders and a level switch
 * likewise. Background off is reported too. Exit 1 on any FAIL or a software adapter. Cold, the coadds build
 * first (minutes); warm, a few minutes.
 */
import { mkdirSync } from 'node:fs';
import type { AutomationWindow } from '@roman-explorer/shared/@types/automation/AutomationWindow';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Browser, Page } from 'playwright';
import { assertWebGpu } from '../shot/assertWebGpu';
import { launchGpuChromium } from '../shot/launchGpuChromium';
import { APP_TITLE, URL_REQUIRED } from '../shot/shot.constants';
import type { DrawnState } from './@types/DrawnState';
import type { SeamArgs } from './@types/SeamArgs';
import type { SeamField } from './@types/SeamField';
import type { SeamRow } from './@types/SeamRow';
import {
    CROP_SIZE,
    DRAWN_POLL_MS,
    DRAWN_TIMEOUT_MS,
    PAGE_MODULE,
    RESOURCE_BUFFER,
    SEAM_DPR,
    SEAM_FIELDS,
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

/** Polls until every coadd is drawn at the target level and the stream is ready, or the timeout. */
async function waitDrawn(page: Page): Promise<DrawnState> {
    const started = Date.now();
    let state: DrawnState = { drawn: false, detail: 'not polled', levels: {} };
    while (Date.now() - started < DRAWN_TIMEOUT_MS) {
        await page.waitForTimeout(DRAWN_POLL_MS);
        state = await inPage<DrawnState>(page, 'seamDrawn');
        if (state.drawn) break;
    }
    return state;
}

async function showZoom(page: Page, zoom: SeamZoom): Promise<SeamRow> {
    await inPage(page, 'seamGoto', zoom.fovDeg);
    const started = Date.now();
    const state = await waitDrawn(page);
    const levels = [...new Set(Object.values(state.levels))];
    const inRange = levels.length === 1 && levels[0] >= zoom.minLevel && levels[0] <= zoom.maxLevel;
    console.log(
        `${zoom.name} (fov ${zoom.fovDeg}): ${state.detail}, after ${((Date.now() - started) / 1000).toFixed(0)} s`,
    );
    return {
        name: `drawn ${zoom.name}`,
        pass: state.drawn && inRange,
        detail: `levels drawn ${levels.join(',')} (wanted ${zoom.minLevel}-${zoom.maxLevel}); ${state.detail}`,
        ratio: null,
    };
}

/** One field in a fresh page (its own store and saved processing recipe): every zoom and mode, then the level switch. */
async function runField(
    browser: Browser,
    url: string,
    field: SeamField,
    shots: string | null,
    report: (rows: SeamRow[]) => void,
): Promise<void> {
    const page = await browser.newPage({ viewport: SEAM_VIEWPORT, deviceScaleFactor: SEAM_DPR });
    try {
        page.on('pageerror', (e) => console.error(`seam-check: page error: ${e.message}`));
        await page.addInitScript(
            (size) => performance.setResourceTimingBufferSize(size),
            RESOURCE_BUFFER,
        );
        const [first] = SEAM_ZOOMS;
        await page.goto(`${url}/#${field.view}&fov=${first.fovDeg}`);
        if ((await page.title()) !== APP_TITLE)
            throw new Error(`${url} is not ${APP_TITLE}\n${USAGE}`);
        await assertWebGpu(page);
        await page.waitForFunction(() => (window as AutomationWindow).__romanExplorer?.isSettled());
        console.log(`field ${field.name}: ${await inPage<string>(page, 'seamSetup', field)}`);
        const dir = shots && `${shots}/${field.name}`;
        if (dir) mkdirSync(dir, { recursive: true });

        // Modes run inside each zoom: back at a coarser zoom, chunks fetched at a finer one make the drawn level ambiguous.
        const measure = async (zoom: SeamZoom) => {
            for (const mode of SEAM_MODES) {
                const label = `${mode.name}:${zoom.name}`;
                await inPage(page, 'seamMode', mode);
                // A mode can want more chunks (contrast's base view): measure only once the stream is ready again.
                const settled = await waitDrawn(page);
                if (!settled.drawn)
                    report([
                        {
                            name: `drawn ${label}`,
                            pass: false,
                            detail: settled.detail,
                            ratio: null,
                        },
                    ]);
                // The switch zoom's own lines are not rows: it is measured for the level-switch regions only.
                const rows = await inPage<SeamRow[]>(page, 'seamMeasure', label, true);
                if (zoom === SWITCH_ZOOM) continue;
                report(rows);
                if (dir) await shoot(page, dir, label, 'on');
                await inPage(page, 'seamBackground', false);
                report(await inPage(page, 'seamMeasure', label, false));
                if (dir) await shoot(page, dir, label, 'off');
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
        await page.close();
    }
}

/** Per mode, the passing rows of that mode and the shared drawn rows; then the worst required step. */
function tally(rows: SeamRow[]): string {
    const modes = SEAM_MODES.map(({ name }) => {
        const own = rows.filter((r) => r.name.startsWith('drawn') || r.name.includes(`${name}:`));
        return `${name} ${own.filter((r) => r.pass).length}/${own.length}`;
    });
    const worst = rows.reduce<SeamRow | null>(
        (w, r) => (r.ratio !== null && (w === null || r.ratio > (w.ratio ?? 0)) ? r : w),
        null,
    );
    return `${modes.join(', ')}; worst ${worst ? `${worst.ratio?.toFixed(2)} sigma at ${worst.name}` : 'none'}`;
}

async function main(): Promise<void> {
    const { url, shots } = parseArgs(process.argv.slice(2));
    const browser = await launchGpuChromium();
    const byField = new Map<string, SeamRow[]>();
    try {
        for (const field of SEAM_FIELDS) {
            const rows: SeamRow[] = [];
            byField.set(field.name, rows);
            await runField(browser, url, field, shots, (more) => {
                for (const r of more)
                    console.log(`${r.name} ${r.pass ? 'PASS' : 'FAIL'}  ${r.detail}`);
                rows.push(...more);
            });
        }
    } finally {
        await browser.close();
    }
    const results = [...byField.values()].flat();
    for (const [name, rows] of byField) console.log(`${name}: ${tally(rows)}`);
    const failed = results.filter((r) => !r.pass);
    console.log(`${results.length - failed.length}/${results.length} PASS`);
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
