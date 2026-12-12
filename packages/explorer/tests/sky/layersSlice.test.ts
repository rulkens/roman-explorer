import { expect, test } from 'vitest';
import { layerToggled } from '../../src/store/layers/actions';
import { layersSlice } from '../../src/store/layers/layersSlice';
import { LAYERS } from '../../src/store/layers/layers.constants';

test('every layer starts at its registry default', () => {
    const state = layersSlice.reducer(undefined, { type: '@@init' });
    expect(state).toEqual(Object.fromEntries(LAYERS.map((l) => [l.id, l.defaultVisible])));
    expect(state.constellations).toBe(false);
});

test('a toggle flips one layer and leaves the others', () => {
    const before = layersSlice.reducer(undefined, { type: '@@init' });
    const after = layersSlice.reducer(before, layerToggled('constellations'));
    expect(after).toEqual({ ...before, constellations: true });
    expect(layersSlice.reducer(after, layerToggled('constellations'))).toEqual(before);
});
