import { expect, test } from 'vitest';
import { readAvm } from '../../tools/pressBench/avm/readAvm';

/** A JPEG head: SOI, an APP1 holding the XMP text, then a baseline SOF0 of the given size. */
function jpeg(width: number, height: number, xmp: string): Uint8Array {
    const text = new TextEncoder().encode(xmp);
    const app1 = [0xff, 0xe1, (text.length + 2) >> 8, (text.length + 2) & 0xff, ...text];
    const sof = [0xff, 0xc0, 0, 17, 8, height >> 8, height & 0xff, width >> 8, width & 0xff, 3];
    return new Uint8Array([0xff, 0xd8, ...app1, ...sof]);
}

const seq = (tag: string, values: number[]) =>
    `<avm:Spatial.${tag}><rdf:Seq>${values.map((v) => `<rdf:li>${v}</rdf:li>`).join('')}</rdf:Seq></avm:Spatial.${tag}>`;

test('readAvm reads Spatial.ReferenceValue, Scale and Rotation from an XMP packet', () => {
    const xmp = `${seq('ReferenceValue', [160.9, -59.9])}${seq('Scale', [-2.7e-5, 2.7e-5])}<avm:Spatial.Rotation>12</avm:Spatial.Rotation>`;
    const avm = readAvm(jpeg(2000, 1000, xmp));
    // No ReferencePixel: the reference value is the centre, the fov 2000 px x 2.7e-5 deg.
    expect(avm?.size).toEqual([2000, 1000]);
    expect(avm?.view.ra).toBeCloseTo(160.9, 9);
    expect(avm?.view.dec).toBeCloseTo(-59.9, 9);
    expect(avm?.view.fovDeg).toBeCloseTo(0.054, 9);
    expect(avm?.view.rotationDeg).toBeCloseTo(12, 6);
});

test('readAvm scales FITS reference pixels of a larger ReferenceDimension onto the JPEG', () => {
    // The JPEG is the 4000 x 2000 TIFF shrunk 4x. FITS pixel (1000.5, 1000.5), y up, is JPEG (250, 250), y down:
    // 250 px left of the centre, and left is east. At 1.08e-4 deg per JPEG px on the equator that puts the
    // centre 0.027 deg west (atan(0.027 deg) differs by 1e-8 deg).
    const xmp = `${seq('ReferenceValue', [30, 0])}${seq('Scale', [-2.7e-5, 2.7e-5])}<avm:Spatial.Rotation>0</avm:Spatial.Rotation>${seq('ReferenceDimension', [4000, 2000])}${seq('ReferencePixel', [1000.5, 1000.5])}`;
    const avm = readAvm(jpeg(1000, 500, xmp));
    expect(avm?.view.ra).toBeCloseTo(29.973, 6);
    expect(avm?.view.dec).toBeCloseTo(0, 9);
    expect(avm?.view.fovDeg).toBeCloseTo(0.108, 9);
});

test('readAvm without AVM is null', () => {
    expect(readAvm(jpeg(100, 100, '<x:xmpmeta></x:xmpmeta>'))).toBeNull();
});
