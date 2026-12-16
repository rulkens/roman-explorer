/**
 * press-bench: renders each press field's frames framed on NASA's image and scores them per region
 * (`npm run press-bench -- --url http://[::1]:<port>`; README). Headless GPU Chromium opens the running explorer
 * on the frame's view (from the JPEG's AVM, else the field's hand-set view), draws the field's preset over the
 * frame's sky outline and reads the overlay back; metrics/score.py registers NASA's JPEG onto it by star ICP and
 * writes the per-region measures and a report. A guide, not a target: nothing here passes or fails a look.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { AutomationWindow } from '@roman-explorer/shared/@types/automation/AutomationWindow';
import type { Browser, Page } from 'playwright';
import { assertGpu } from '../shot/assertGpu';
import { assertWebGpu } from '../shot/assertWebGpu';
import { launchGpuChromium } from '../shot/launchGpuChromium';
import { APP_TITLE, URL_REQUIRED } from '../shot/shot.constants';
import type { BenchArgs } from './@types/BenchArgs';
import type { BenchStatus } from './@types/BenchStatus';
import type { PressField } from './@types/PressField';
import type { PressView } from './@types/PressView';
import { jpegSize } from './avm/jpegSize';
import { readAvm } from './avm/readAvm';
import { framePolygon } from './geometry/framePolygon';
import { frameView } from './geometry/frameView';
import { viewWcs } from './geometry/viewWcs';
import { ensureRef } from './refs/ensureRef';
import {
    BASELINE,
    BENCH_DPR,
    BENCH_WIDTH_PX,
    DEFAULT_OUT,
    DRAWN_POLL_MS,
    DRAWN_TIMEOUT_MS,
    PAGE_MODULE,
    PRESS_FIELDS,
    PYTHON,
    STABLE_POLLS,
    USAGE,
} from './pressBench.constants';

function parseArgs(args: string[]): BenchArgs {
    const options: Record<string, string> = {};
    for (let i = 0; i < args.length; i += 2) {
        if (!['--url', '--field', '--out', '--baseline'].includes(args[i]) || !args[i + 1])
            throw new Error(USAGE);
        options[args[i]] = args[i + 1];
    }
    if (!options['--url']) throw new Error(`${URL_REQUIRED}\n${USAGE}`);
    if (options['--baseline'] && options['--baseline'] !== 'write') throw new Error(USAGE);
    const run = new Date().toISOString().replace(/[:.]/g, '-');
    return {
        url: options['--url'].replace(/\/$/, ''),
        field: options['--field'] ?? null,
        out: resolve(options['--out'] ?? join(DEFAULT_OUT, run)),
        writeBaseline: options['--baseline'] === 'write',
    };
}

function inPage<T>(page: Page, name: string, ...args: unknown[]): Promise<T> {
    return page.evaluate(
        async ([path, fn, rest]) => (await import(/* @vite-ignore */ path))[fn](...rest),
        [PAGE_MODULE, name, args] as const,
    );
}

/** Our render of one frame as PNG bytes: the view, the preset over the outline, polled until the frame holds still. */
async function render(
    browser: Browser,
    url: string,
    preset: string,
    view: PressView,
    size: Vec2,
    polygon: Vec2[],
): Promise<Buffer> {
    const page = await browser.newPage({
        viewport: { width: size[0], height: size[1] },
        deviceScaleFactor: BENCH_DPR,
    });
    try {
        page.on('pageerror', (e) => console.error(`press-bench: page error: ${e.message}`));
        await assertGpu(page);
        const { ra, dec, fovDeg, rotationDeg } = view;
        await page.goto(`${url}/#ra=${ra}&dec=${dec}&fov=${fovDeg}&rot=${rotationDeg}`);
        if ((await page.title()) !== APP_TITLE) throw new Error(`${url} is not ${APP_TITLE}`);
        await assertWebGpu(page);
        const outcome = await page
            .waitForFunction(() => {
                const hook = (window as AutomationWindow).__romanExplorer;
                return hook?.coverageError() ?? hook?.isSettled() === true;
            })
            .then((handle) => handle.jsonValue());
        if (typeof outcome === 'string') throw new Error(`coverage failed to load: ${outcome}`);
        console.log(`  ${await inPage<string>(page, 'benchSetup', preset, polygon)}`);
        const started = Date.now();
        let [last, same] = ['', 0];
        while (same < STABLE_POLLS) {
            if (Date.now() - started > DRAWN_TIMEOUT_MS) throw new Error('the frame never settled');
            await page.waitForTimeout(DRAWN_POLL_MS);
            const status = await inPage<BenchStatus>(page, 'benchStatus');
            same = status.ready && status.hash === last ? same + 1 : 0;
            last = status.hash;
            console.log(
                `  ${status.detail}, frame ${status.hash}${same ? ` (still ${same})` : ''}`,
            );
        }
        return Buffer.from(await inPage<string>(page, 'benchPng'), 'base64');
    } finally {
        await page.close();
    }
}

/** Every frame of one field: render, score, and the field's report from the frames' parts. */
async function runField(
    browser: Browser,
    args: BenchArgs,
    field: PressField,
): Promise<Record<string, unknown>> {
    const scores: Record<string, unknown> = {};
    if (field.frames.length === 0) {
        console.log(`${field.id}: skipped (no frame)`);
        return scores;
    }
    const refPath = await ensureRef(field);
    const bytes = new Uint8Array(readFileSync(refPath));
    const size = jpegSize(bytes);
    const view = readAvm(bytes)?.view ?? field.view;
    if (!size || !view) {
        console.log(`${field.id}: skipped (no AVM in the JPEG and no hand-set view)`);
        return scores;
    }
    const wcs = viewWcs(view, size);
    const parts: string[] = [];
    for (const frame of field.frames) {
        const key = `${field.id}/${frame.name}`;
        const [x0, y0, x1, y1] = frame.rect;
        const benchSize: Vec2 = [
            BENCH_WIDTH_PX,
            Math.round((BENCH_WIDTH_PX * (y1 - y0) * size[1]) / ((x1 - x0) * size[0])),
        ];
        const dir = join(args.out, field.id, frame.name);
        mkdirSync(dir, { recursive: true });
        console.log(`${key}: ${benchSize.join('x')} px`);
        const frameV = frameView(wcs, size, frame.rect);
        const polygon = framePolygon(wcs, size, frame.rect);
        writeFileSync(
            join(dir, 'ours.png'),
            await render(browser, args.url, field.preset, frameV, benchSize, polygon),
        );
        const { title, credit, page } = field;
        const about = {
            key,
            title,
            credit,
            page,
            refPath,
            refSize: size,
            rect: frame.rect,
            size: benchSize,
            view: frameV,
        };
        writeFileSync(join(dir, 'view.json'), JSON.stringify(about, null, 2));
        const python = spawnSync(PYTHON[0], [...PYTHON.slice(1), dir, '--baseline', BASELINE], {
            stdio: 'inherit',
        });
        if (python.status !== 0) {
            console.error(`${key}: score.py exited ${python.status}`);
            process.exitCode = 1;
            continue;
        }
        const score = JSON.parse(readFileSync(join(dir, 'score.json'), 'utf8'));
        if (score.registered) scores[key] = score.metrics;
        parts.push(readFileSync(join(dir, 'report.md'), 'utf8'));
    }
    const head = `# ${field.title}: press bench\n\nReference: [${field.url}](${field.url}) ([release](${field.page})). Credit: ${field.credit}.\n`;
    writeFileSync(join(args.out, field.id, 'report.md'), [head, ...parts].join('\n'));
    return scores;
}

async function main(): Promise<void> {
    const args = parseArgs(process.argv.slice(2));
    const fields = PRESS_FIELDS.filter((f) => args.field === null || f.id === args.field);
    if (fields.length === 0)
        throw new Error(
            `no field ${args.field}; fields: ${PRESS_FIELDS.map((f) => f.id).join(', ')}`,
        );
    const browser = await launchGpuChromium();
    const scores: Record<string, unknown> = {};
    try {
        for (const field of fields) Object.assign(scores, await runField(browser, args, field));
    } finally {
        await browser.close();
    }
    if (args.writeBaseline) {
        const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
        writeFileSync(BASELINE, `${JSON.stringify({ ...baseline, ...scores }, null, 2)}\n`);
        console.log(`baseline: ${Object.keys(scores).length} frames written to ${BASELINE}`);
    }
    console.log(`reports: ${args.out}/<field>/report.md`);
}

main().catch((err: unknown) => {
    console.error(`press-bench: ${err instanceof Error ? err.message : err}`);
    process.exit(1);
});
