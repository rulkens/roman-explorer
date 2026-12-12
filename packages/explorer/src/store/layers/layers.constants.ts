import type { LayerDefinition } from '../../@types/layers/LayerDefinition';

/** A new sky layer is one row here plus its case in the adapter's `setLayerVisible`. */
export const LAYERS: readonly LayerDefinition[] = [
    { id: 'background', label: 'Background map', defaultVisible: true },
    { id: 'coverage', label: 'Roman coverage', defaultVisible: true },
    { id: 'constellations', label: 'Constellations', defaultVisible: false },
];
