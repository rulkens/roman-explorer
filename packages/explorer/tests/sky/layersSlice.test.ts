import { expect, test } from 'vitest';
import { layerToggled } from '../../src/store/layers/actions';
import { layersSlice } from '../../src/store/layers/layersSlice';

test('a toggle flips one layer and leaves the others', () => {
    const before = layersSlice.reducer(undefined, { type: '@@init' });
    const after = layersSlice.reducer(before, layerToggled('constellations'));
    expect(after).toEqual({ ...before, visible: { ...before.visible, constellations: true } });
    expect(layersSlice.reducer(after, layerToggled('constellations'))).toEqual(before);
});
