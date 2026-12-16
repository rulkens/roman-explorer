import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { VisitArray } from '../../src/@types/asdf/VisitArray';
import { parseAsdfTree } from '../../src/utils/asdf/parseAsdfTree';

const ALL: VisitArray[] = ['data', 'weight', 'context'];

const yaml = readFileSync(
    new URL('../fixtures/asdf/ngc2862-head-excerpt.yaml', import.meta.url),
    'utf8',
);

test('parseAsdfTree reads shape and the core WCS of NGC 2862 F158', () => {
    const tree = parseAsdfTree(yaml, 100, ALL);
    expect(tree.shape).toEqual([5000, 5000]);
    expect(tree.wcs.crpix).toEqual([-40800.5, 50399.5]);
    expect(tree.wcs.crval).toEqual([141.92307692307693, 27.486426250381285]);
    expect(tree.wcs.cd).toEqual([-1.5277777777777777e-5, 0, 0, 1.5277777777777777e-5]);
});

test('parseAsdfTree gives the block of data, weight and context, and the context planes', () => {
    const tree = parseAsdfTree(yaml, 100, ALL);
    expect(tree.blocks).toEqual({ data: 0, weight: 1, context: 2 });
    expect(tree.contextPlanes).toBe(1);
});

test('parseAsdfTree reads the inputs of NGC 2862 F158 in order', () => {
    const { inputs } = parseAsdfTree(yaml, 100, ALL);
    expect(inputs).toHaveLength(9);
    expect(inputs[0]).toBe('r0102004003001005001_0001_wfi13_f158_cal.asdf');
    expect(inputs[8]).toBe('r0102004003001005001_0004_wfi17_f158_cal.asdf');
});

test('parseAsdfTree rejects members that do not fill the context planes', () => {
    const twoPlanes = yaml.replace('shape: [1, 5000, 5000]', 'shape: [2, 5000, 5000]');
    expect(twoPlanes).not.toBe(yaml);
    expect(() => parseAsdfTree(twoPlanes, 100, ALL)).toThrow(
        /9 members do not fill 2 context plane\(s\)/,
    );
});

test('parseAsdfTree throws, fast, when the resample block names no members', () => {
    const deep = `${'            nested: value\n'.repeat(40)}`;
    const noMembers = yaml.replace(/^ {4}resample:\n(?: {6}.*\n)+/m, `    resample:\n${deep}`);
    expect(noMembers).not.toContain('members:');
    expect(() => parseAsdfTree(noMembers, 100, ALL)).toThrow(/meta.resample.members not found/);
});

test('parseAsdfTree treats an empty members list as not found', () => {
    const empty = yaml.replace(/members: \[[^\]]*\]/, 'members: []');
    expect(empty).not.toBe(yaml);
    expect(() => parseAsdfTree(empty, 100, ALL)).toThrow(/meta.resample.members not found/);
});

test('parseAsdfTree rejects a weight that is not little-endian float32', () => {
    const weightAt = yaml.indexOf('  weight: !core');
    const big =
        yaml.slice(0, weightAt) +
        yaml.slice(weightAt).replace('byteorder: little', 'byteorder: big');
    expect(big).not.toBe(yaml);
    expect(() => parseAsdfTree(big, 100, ALL)).toThrow(/roman.weight byteorder is big/);
});

test('parseAsdfTree rejects a context whose image shape is not the science shape', () => {
    const odd = yaml.replace('shape: [1, 5000, 5000]', 'shape: [1, 5000, 4000]');
    expect(odd).not.toBe(yaml);
    expect(() => parseAsdfTree(odd, 100, ALL)).toThrow(/roman.context shape/);
});

test('parseAsdfTree names the missing field', () => {
    expect(() => parseAsdfTree('roman:\n  meta: {}\n', 100, ALL)).toThrow(/data/);
});

test('parseAsdfTree refuses a science array that is not little-endian float32', () => {
    const big = yaml.replace(/^( {4}byteorder: )little$/m, '$1big');
    const wide = yaml.replace(/^( {4}datatype: )float32$/m, '$1float64');
    expect(big).not.toBe(yaml);
    expect(wide).not.toBe(yaml);
    expect(() => parseAsdfTree(big, 100, ALL)).toThrow(/big/);
    expect(() => parseAsdfTree(wide, 100, ALL)).toThrow(/float64/);
});

test('parseAsdfTree reads a head without weight or context when only the science array is asked for', () => {
    const scienceOnly = yaml.replace(
        /^ {2}(context|weight): !core\/ndarray-[\d.]+\n(?: {4}\w+: .*\n)+/gm,
        '',
    );
    expect(scienceOnly).not.toContain('  weight: !core');
    expect(() => parseAsdfTree(scienceOnly, 100, ALL)).toThrow(/roman.weight not found/);
    const tree = parseAsdfTree(scienceOnly, 100, ['data']);
    expect(tree.blocks).toEqual({ data: 0 });
    expect(tree.inputs).toEqual([]);
    expect(tree.shape).toEqual([5000, 5000]);
});
