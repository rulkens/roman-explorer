import { describe, expect, it } from 'vitest';
import type { MosaicDisplay } from '../../src/@types/mosaic/display/MosaicDisplay';
import type { DrawSource } from '../../src/services/mosaicOverlay/@types/DrawSource';
import { drawBackground } from '../../src/services/mosaicOverlay/utils/drawBackground';

const source = (fileSetName: string) =>
    ({ coadd: { ref: { fileSetName } } }) as unknown as DrawSource;
const display = { offsets: { a: 0.3 } } as unknown as MosaicDisplay;

describe('drawBackground', () => {
    it("is the coadd's offset with no slope", () => {
        expect(drawBackground(display, source('a'))).toEqual([0.3, 0, 0]);
        expect(drawBackground(display, source('b'))).toEqual([0, 0, 0]);
    });
});
