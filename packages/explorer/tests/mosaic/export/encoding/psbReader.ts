import { expect } from 'vitest';

/** A PSB reader written from Adobe's Photoshop File Formats spec (version 2), independent of the encoder. */
export function readPsb(file: Uint8Array) {
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    let at = 26; // past the header
    const take = (n: number) => (at += n) - n;
    const skip = (n: number) => void take(n); // not `at += u32()`: that reads `at` before u32() moves it
    const [u8, u16, i16] = [
        () => file[take(1)],
        () => view.getUint16(take(2)),
        () => view.getInt16(take(2)),
    ];
    const [u32, i32] = [() => view.getUint32(take(4)), () => view.getInt32(take(4))];
    const u64 = () => u32() * 2 ** 32 + u32();
    const text = (n: number) => String.fromCharCode(...file.subarray(take(n), at));
    skip(u32()); // colour mode data
    const resources = u32();
    skip(resources);
    const layerAndMask = u64();
    const layerAndMaskEnd = at + layerAndMask;
    const layerInfo = u64();
    const globalMask = u32();
    const lr16 = { signature: text(4), key: text(4), length: u64(), at };
    const layers = Array.from({ length: i16() }, () => {
        const rect = [i32(), i32(), i32(), i32()];
        const channels = Array.from({ length: u16() }, () => ({ id: i16(), length: u64() }));
        const [signature, blend] = [text(4), text(4)];
        const [opacity, clipping, flags] = [u8(), u8(), u8(), u8()];
        const extraEnd = u32() + at;
        skip(u32()); // layer mask data
        skip(u32()); // blending ranges
        const nameLength = u8();
        const name = text(nameLength);
        skip((4 - ((1 + nameLength) % 4)) % 4); // Pascal string padded to 4
        const blocks = new Map<string, Uint8Array>();
        while (at < extraEnd) {
            expect(text(4)).toBe('8BIM');
            const key = text(4);
            const length = u32();
            blocks.set(key, file.subarray(take(length), at));
        }
        const luni = blocks.get('luni')!;
        const unicode = new DataView(luni.buffer, luni.byteOffset);
        const chars = Array.from({ length: unicode.getUint32(0) }, (_, i) =>
            unicode.getUint16(4 + 2 * i),
        );
        const fields = { rect, channels, signature, blend, opacity, clipping, flags, name, blocks };
        return { ...fields, luni: String.fromCharCode(...chars) };
    });
    // A channel's data: compression u16, then its plane; `planes` holds where each non-empty plane's samples start.
    const planes = layers.map(({ channels }) =>
        channels.flatMap(({ length }) => {
            const start = take(length);
            expect(view.getUint16(start)).toBe(0);
            return length > 2 ? [start + 2] : [];
        }),
    );
    const lr16End = at;
    at = layerAndMaskEnd;
    const mergedCompression = u16();
    return {
        resources,
        layerAndMask,
        layerAndMaskEnd,
        layerInfo,
        globalMask,
        lr16,
        layers,
        planes,
        lr16End,
        mergedCompression,
        merged: at,
    };
}
