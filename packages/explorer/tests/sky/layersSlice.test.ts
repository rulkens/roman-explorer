import { expect, test } from 'vitest';
import layersReducer, { layerToggled } from '../../src/store/layers/layersSlice';
import { LAYERS } from '../../src/store/layers/layers.constants';

test('every layer starts at its registry default', () => {
    const state = layersReducer(undefined, { type: '@@init' });
    expect(state).toEqual(Object.fromEntries(LAYERS.map((l) => [l.id, l.defaultVisible])));
    expect(state.constellations).toBe(false);
});

test('a toggle flips one layer and leaves the others', () => {
    const before = layersReducer(undefined, { type: '@@init' });
    const after = layersReducer(before, layerToggled('constellations'));
    expect(after).toEqual({ ...before, constellations: true });
    expect(layersReducer(after, layerToggled('constellations'))).toEqual(before);
});
