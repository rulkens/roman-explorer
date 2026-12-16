import { expect, test } from 'vitest';
import type { Region } from '../../src/@types/skycells/Region';
import { parseBuildArgs } from '../../src/utils/skycells/parseBuildArgs';

const regions = [{ name: 'Orion' }, { name: 'Fornax A' }] as Region[];

test('parseBuildArgs names every unknown region and the known ones', () => {
    expect(() => parseBuildArgs(['Orion', 'Nowhere', 'Elsewhere'], regions)).toThrow(
        /"Nowhere", "Elsewhere"[\s\S]*Orion/,
    );
});

test('parseBuildArgs takes the shard apart from the region names', () => {
    const args = parseBuildArgs(['--shard=1/4', 'Orion'], regions);
    expect(args.wanted).toEqual(new Set(['Orion']));
    expect(args.shard).toEqual({ index: 1, count: 4 });
    expect(parseBuildArgs([], regions).wanted).toEqual(new Set(['Orion', 'Fornax A']));
});
