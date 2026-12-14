import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { DrawSource } from '../@types/DrawSource';

/** What a draw subtracts as its background (OverlayDraw): its coadd's seam offset, flat across the chunk. */
export function drawBackground(display: MosaicDisplay, { coadd }: DrawSource): Vec3 {
    return [display.offsets[coadd.ref.fileSetName] ?? 0, 0, 0];
}
