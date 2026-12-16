import { expect, test } from 'vitest';
import { parseLevelRoute } from '../../src/devServer/levels/levelRoutes';

const fileSetName = 'r01020_p_v04003001005001_142p27x59y40_f158';
const base = `/levels/1020/${fileSetName}`;
const coadd = { program: 1020, fileSetName };

test('traversal and malformed segments are rejected', () => {
    expect(parseLevelRoute('/levels/1020/..%2F..%2Fetc/manifest.json')).toBeNull();
    expect(parseLevelRoute('/levels/1020/%2e%2e/manifest.json')).toBeNull();
    expect(parseLevelRoute('/levels/1020/..%252F..%252Fetc/manifest.json')).toBeNull();
    expect(parseLevelRoute(`/levels/1020/%2e%2e/${fileSetName}/manifest.json`)).toBeNull();
    expect(parseLevelRoute('/levels/1020/r01020_x/0/0_0')).toBeNull();
    expect(parseLevelRoute(`${base}/6/0_0`)).toBeNull();
    // Level 1 is a 4 × 4 grid, so column 8 lies outside it.
    expect(parseLevelRoute(`${base}/1/8_0`)).toBeNull();
    expect(parseLevelRoute(`/levels/1234567/${fileSetName}/manifest.json`)).toBeNull();
    expect(parseLevelRoute(`/levels/1020/../${fileSetName}/manifest.json`)).toBeNull();
    expect(parseLevelRoute(`${base}/manifest.json/extra`)).toBeNull();
});

test("a program that is not the file set's rNNNNN is rejected", () => {
    expect(parseLevelRoute(`/levels/1021/${fileSetName}/manifest.json`)).toBeNull();
    expect(parseLevelRoute(`/levels/01020/${fileSetName}/manifest.json`)).toEqual({
        kind: 'manifest',
        coadd,
    });
});

test('the manifest, a chunk and the edges paths parse', () => {
    expect(parseLevelRoute(`${base}/manifest.json`)).toEqual({ kind: 'manifest', coadd });
    expect(parseLevelRoute(`${base}/0/7_7`)).toEqual({
        kind: 'chunk',
        coadd,
        key: { fileSetName, level: 0, cx: 7, cy: 7 },
    });
    expect(parseLevelRoute(`${base}/edges`)).toEqual({ kind: 'edges', coadd });
});

test('parseLevelRoute reads a mask path', () => {
    expect(parseLevelRoute(`${base}/0/7_7.mask`)).toEqual({
        kind: 'mask',
        coadd,
        key: { fileSetName, level: 0, cx: 7, cy: 7 },
    });
    // Level 1 is a 4 × 4 grid; the on-disk name and a bare suffix are no route.
    expect(parseLevelRoute(`${base}/1/8_0.mask`)).toBeNull();
    expect(parseLevelRoute(`${base}/0/7_7.mask.gz`)).toBeNull();
    expect(parseLevelRoute(`${base}/0/.mask`)).toBeNull();
});

test('parseLevelRoute reads /levels/progress', () => {
    expect(parseLevelRoute('/levels/progress')).toEqual({ kind: 'progress' });
    expect(parseLevelRoute('/levels/progress/extra')).toBeNull();
});
