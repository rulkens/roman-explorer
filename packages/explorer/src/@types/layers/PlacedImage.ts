import type { AladinImage } from 'aladin-lite';

/**
 * One mosaic tile on the sky: the Aladin image and the image layer name it was placed under.
 * `settled` once Aladin has loaded or refused the image; `stale` once clear() ran before that.
 */
export type PlacedImage = { layer: string; image: AladinImage; settled: boolean; stale: boolean };
