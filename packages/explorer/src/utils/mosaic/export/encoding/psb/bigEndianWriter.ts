/**
 * Appends big-endian fields in order (each call returns the writer, so calls chain); `bytes()` joins them.
 * `block` writes a length field, then `data` zero-padded to `align`: the length counts the pad, as a PSB's
 * tagged blocks need. u64 splits into two u32 words: lengths past 2³² stay exact below 2⁵³.
 */
export function bigEndianWriter() {
    const parts: Uint8Array[] = [];
    const field = (size: number, set: (view: DataView) => void) => {
        const part = new Uint8Array(size);
        set(new DataView(part.buffer));
        parts.push(part);
    };
    return {
        get length() {
            return parts.reduce((sum, part) => sum + part.length, 0);
        },
        u8(n: number) {
            field(1, (v) => v.setUint8(0, n));
            return this;
        },
        i16(n: number) {
            field(2, (v) => v.setInt16(0, n));
            return this;
        },
        u16(n: number) {
            field(2, (v) => v.setUint16(0, n));
            return this;
        },
        i32(n: number) {
            field(4, (v) => v.setInt32(0, n));
            return this;
        },
        u32(n: number) {
            field(4, (v) => v.setUint32(0, n));
            return this;
        },
        u64(n: number) {
            field(8, (v) => {
                v.setUint32(0, Math.floor(n / 2 ** 32));
                v.setUint32(4, n % 2 ** 32);
            });
            return this;
        },
        f64(n: number) {
            field(8, (v) => v.setFloat64(0, n));
            return this;
        },
        /** One byte per char: signatures and keys. */
        ascii(s: string) {
            parts.push(Uint8Array.from(s, (c) => c.charCodeAt(0)));
            return this;
        },
        /** A u32 count of UTF-16 code units, then the units. */
        unicode(s: string) {
            this.u32(s.length);
            field(2 * s.length, (v) => {
                for (let i = 0; i < s.length; i++) v.setUint16(2 * i, s.charCodeAt(i));
            });
            return this;
        },
        raw(bytes: Uint8Array) {
            parts.push(bytes);
            return this;
        },
        /** Zeros up to the next multiple of `align` of everything written so far. */
        pad(align: number) {
            parts.push(new Uint8Array((align - (this.length % align)) % align));
            return this;
        },
        block(lengthBytes: 4 | 8, align: number, data: Uint8Array) {
            const padded = new Uint8Array(data.length + ((align - (data.length % align)) % align));
            padded.set(data);
            if (lengthBytes === 8) this.u64(padded.length);
            else this.u32(padded.length);
            return this.raw(padded);
        },
        bytes() {
            const out = new Uint8Array(this.length);
            parts.reduce((at, part) => (out.set(part, at), at + part.length), 0);
            return out;
        },
    };
}
