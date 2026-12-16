import type { AvmView } from '../@types/AvmView';
import type { TanWcs } from '../@types/TanWcs';
import { FULL_RECT, XMP_SCAN_BYTES } from '../pressBench.constants';
import { frameView } from '../geometry/frameView';
import { jpegSize } from './jpegSize';

/** An `avm:Spatial.<tag>` value as numbers: an rdf:Seq's items or a lone value; empty when absent. */
function numbers(xmp: string, tag: string): number[] {
    const element = new RegExp(`<avm:Spatial\\.${tag}>([\\s\\S]*?)</avm:Spatial\\.${tag}>`).exec(
        xmp,
    );
    if (!element) return [];
    const items = [...element[1].matchAll(/<rdf:li>([^<]*)<\/rdf:li>/g)].map((m) => m[1]);
    return (items.length ? items : [element[1]]).map(Number);
}

/**
 * AVM Spatial.* from the JPEG's XMP packet, as the view centred on the image; null without them.
 * AVM's pixels are FITS pixels of a `ReferenceDimension` image (1-based, y up), usually the full-size TIFF the
 * JPEG was shrunk from, so they are scaled by width / ReferenceDimension. Without ReferencePixel, the centre.
 */
export function readAvm(bytes: Uint8Array): AvmView | null {
    const size = jpegSize(bytes);
    const xmp = new TextDecoder('latin1').decode(bytes.subarray(0, XMP_SCAN_BYTES));
    const [ra, dec] = numbers(xmp, 'ReferenceValue');
    const [scale] = numbers(xmp, 'Scale');
    const [rotation] = numbers(xmp, 'Rotation');
    if (!size || ![ra, dec, scale, rotation].every(Number.isFinite)) return null;
    const [dimX = size[0], dimY = size[1]] = numbers(xmp, 'ReferenceDimension');
    const [pixX = (dimX + 1) / 2, pixY = (dimY + 1) / 2] = numbers(xmp, 'ReferencePixel');
    const k = size[0] / dimX;
    const wcs: TanWcs = {
        refSky: [ra, dec],
        refPx: [(pixX - 0.5) * k, (dimY - pixY + 0.5) * k],
        scaleDeg: Math.abs(scale) / k,
        rotationDeg: rotation,
    };
    return { view: frameView(wcs, size, FULL_RECT), size };
}
