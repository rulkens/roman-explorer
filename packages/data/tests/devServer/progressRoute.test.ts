import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import type { CoaddBuild } from '../../src/@types/levels/build/CoaddBuild';
import { LEVEL_BUILD_FIELDS } from '../../src/devServer/levels/cache/levelBuild.constants';
import type { RangeReader } from '../../src/@types/devServer/RangeReader';
import { serveLevels } from './helpers/serveLevels';
import { BUILD_TEST_TIMEOUT_MS, coadd, fakeReader, syntheticAsdf } from './helpers/syntheticCoadd';
import { writePreview } from './helpers/writePreview';

vi.setConfig({ testTimeout: BUILD_TEST_TIMEOUT_MS });

const unknown = 'r01020_p_v04003001005001_142p27x59y41_f158';

/** Reads `build` events off the stream until `enough` says stop, then hangs up; `snapshotted` runs after the first. */
async function collect(
    url: string,
    enough: (builds: CoaddBuild[]) => boolean,
    snapshotted: () => void = () => {},
): Promise<CoaddBuild[]> {
    const abort = new AbortController();
    const response = await fetch(url, { signal: abort.signal });
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
    const builds: CoaddBuild[] = [];
    let text = '';
    while (!enough(builds)) {
        const { value, done } = await reader.read();
        if (done) break;
        text += value;
        const events = text.split('\n\n');
        text = events.pop()!;
        for (const event of events) {
            const data = event.split('\n').find((line) => line.startsWith('data: '));
            if (!event.startsWith('event: build') || !data) continue;
            builds.push(JSON.parse(data.slice('data: '.length)));
            if (builds.length === 1) snapshotted();
        }
    }
    abort.abort();
    return builds;
}

test('progress answers 400 for a bad name', async () => {
    const { origin } = await serveLevels(fakeReader(syntheticAsdf()));
    expect((await fetch(`${origin}/levels/progress?coadds=../etc`)).status).toBe(400);
    expect((await fetch(`${origin}/levels/progress`)).status).toBe(400);
});

test('progress answers HEAD 405 rather than a stream that never ends', async () => {
    const { origin } = await serveLevels(fakeReader(syntheticAsdf()));
    const url = `${origin}/levels/progress?coadds=${coadd.fileSetName}`;
    expect((await fetch(url, { method: 'HEAD' })).status).toBe(405);
});

test('progress snapshot says done for a cached coadd and idle for an unknown one', async () => {
    const { root, origin } = await serveLevels(fakeReader(syntheticAsdf()));
    mkdirSync(join(root, coadd.fileSetName));
    writeFileSync(
        join(root, coadd.fileSetName, 'manifest.json'),
        JSON.stringify(LEVEL_BUILD_FIELDS),
    );
    const url = `${origin}/levels/progress?coadds=${coadd.fileSetName},${unknown}`;
    const snapshot = await collect(url, (builds) => builds.length >= 2);
    expect(snapshot.map(({ fileSetName, phase }) => [fileSetName, phase])).toEqual([
        [coadd.fileSetName, 'done'],
        [unknown, 'idle'],
    ]);
});

test("progress streams a cold build's stages in order and its reads up to the total", async () => {
    const { origin } = await serveLevels(fakeReader(syntheticAsdf()));
    const url = `${origin}/levels/progress?coadds=${coadd.fileSetName}`;
    // The build starts only from a manifest request, sent once the snapshot is in.
    const manifest = `${origin}/levels/${coadd.program}/${coadd.fileSetName}/manifest.json`;
    const builds = await collect(
        url,
        (seen) => seen.at(-1)?.phase === 'done',
        () => void fetch(manifest),
    );

    expect(builds[0].phase).toBe('idle');
    const stages = builds.map((build) => build.stage).filter((stage) => stage !== null);
    const steps = stages.filter((stage, i) => stage !== stages[i - 1]);
    expect(steps).toEqual(['source', 'verify', 'stack', 'mask', 'crop', 'bin']);
    const { read, total } = builds.at(-1)!;
    expect(total).toBeGreaterThan(0);
    expect(read).toBe(total);
});

test('progress says running for a partial pyramid whose full build is under way', async () => {
    let started!: () => void;
    let release!: () => void;
    const reading = new Promise<void>((resolve) => (started = resolve));
    const gate = new Promise<void>((resolve) => (release = resolve));
    const inner = fakeReader(syntheticAsdf());
    const gated: RangeReader = {
        size: async (url) => (started(), await gate, inner.size(url)),
        read: inner.read,
    };
    const { root, origin } = await serveLevels(gated);
    await writePreview(root);
    const chunk = `${origin}/levels/${coadd.program}/${coadd.fileSetName}/0/0_0`;
    expect((await fetch(chunk)).status).toBe(202);
    await reading;

    const url = `${origin}/levels/progress?coadds=${coadd.fileSetName}`;
    const [snapshot] = await collect(url, (builds) => builds.length >= 1);
    release();
    expect(snapshot.phase).toBe('running');
});
