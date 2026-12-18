import type { AladinInstance } from 'aladin-lite';

/**
 * Aladin 3.9.5's pix2world throws off the projection (it destructures an undefined wasm result), yet
 * its own mousemove and click handlers expect undefined there, so each move over the canvas outside
 * the sky raised a page error. Rest args: Aladin's own callers pass a frame as a third argument.
 */
export function guardPix2world(aladin: AladinInstance): void {
    const pix2world = aladin.pix2world;
    aladin.pix2world = (...args) => {
        try {
            return pix2world.apply(aladin, args);
        } catch {
            return undefined;
        }
    };
}
