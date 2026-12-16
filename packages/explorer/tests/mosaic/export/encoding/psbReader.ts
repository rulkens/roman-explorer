import { expect } from 'vitest';

/** Global tagged blocks whose length is u64 in a PSB, among those Photoshop writes after `Lr16`. */
const U64_KEYS = new Set(['LMsk', 'FMsk', 'cinf']);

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
        const mask = file.subarray(take(u32()), at);
        const ranges = file.subarray(take(u32()), at);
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
        const fields = {
            rect,
            channels,
            signature,
            blend,
            opacity,
            clipping,
            flags,
            mask,
            ranges,
            name,
            blocks,
        };
        return { ...fields, luni: String.fromCharCode(...chars) };
    });
    // A channel's data: compression u16, then the channel; `planes` holds where each non-empty raw plane's samples start.
    const starts = layers.map(({ channels }) => channels.map(({ length }) => take(length)));
    const compressions = starts.map((layer) => layer.map((start) => view.getUint16(start)));
    const planes = starts.map((layer, l) =>
        layer
            .filter((_, c) => layers[l].channels[c].length > 2 && compressions[l][c] === 0)
            .map((start) => start + 2),
    );
    const lr16End = at;
    // A global block's length leaves out its pad to 4: the next block starts at the length rounded up.
    const after: string[] = [];
    at = lr16.at + Math.ceil(lr16.length / 4) * 4;
    while (at < layerAndMaskEnd) {
        skip(4); // `8BIM` or `8B64`
        const key = text(4);
        const length = U64_KEYS.has(key) ? u64() : u32();
        after.push(key);
        skip(Math.ceil(length / 4) * 4);
    }
    expect(at).toBe(layerAndMaskEnd);
    const mergedCompression = u16();
    return {
        resources,
        layerAndMask,
        layerAndMaskEnd,
        layerInfo,
        globalMask,
        lr16,
        layers,
        starts,
        planes,
        compressions,
        lr16End,
        after,
        mergedCompression,
        merged: at,
    };
}
