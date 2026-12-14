/**
 * Last processing recipe step: how bright the finished image is. `gain` scales it.
 * How opaque it sits over the sky map is the viewer's choice (the layers slice's `mosaicOpacity`), not the recipe's.
 */
export type DisplayStep = { kind: 'display'; gain: number };
