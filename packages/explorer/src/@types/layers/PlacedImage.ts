import type { AladinImage } from 'aladin-lite';

/** `settled` once Aladin has loaded or refused the image; `stale` once clear() ran before that. */
export type PlacedImage = { layer: string; image: AladinImage; settled: boolean; stale: boolean };
