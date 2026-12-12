import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { createLevelStore } from '../../src/devServer/levels/levelStore';
import type { LevelManifest } from '../../src/@types/levels/LevelManifest';

let parent = '';
afterEach(() => rmSync(parent, { recursive: true, force: true }));

test('a fileSetName outside the root is refused and writes nothing', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const store = createLevelStore(join(parent, 'levels'));
    const fileSetName = '../escape';
    const manifest = { coadd: { program: 1020, fileSetName } } as LevelManifest;
    const chunk = {
        key: { fileSetName, level: 0, cx: 0, cy: 0 },
        width: 1,
        height: 1,
        gutter: 0,
        data: new Float32Array(1),
    };
    const edges = { width: 1, height: 1, data: new Float32Array(1) };

    await expect(store.write(manifest, [chunk], edges)).rejects.toThrow(/outside/);
    await expect(store.readManifest('..')).rejects.toThrow(/outside/);
    expect(readdirSync(parent)).toEqual([]);
});
