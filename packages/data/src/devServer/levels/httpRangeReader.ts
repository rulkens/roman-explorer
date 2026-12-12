import type { RangeReader } from '../../@types/devServer/RangeReader';

/** Fails unless the server honoured the range: a 200 would be the whole multi-hundred-MB file. */
async function fetchRange(url: string, start: number, endInclusive: number): Promise<Response> {
    const response = await fetch(url, { headers: { Range: `bytes=${start}-${endInclusive}` } });
    if (response.status !== 206)
        throw new Error(`${url} bytes=${start}-${endInclusive}: HTTP ${response.status}`);
    return response;
}

/** Range reads over global `fetch`; the size is the total in `Content-Range: bytes 0-0/<size>`. */
export function createHttpRangeReader(): RangeReader {
    return {
        async size(url) {
            const response = await fetchRange(url, 0, 0);
            await response.arrayBuffer();
            const total = Number(response.headers.get('content-range')?.split('/')[1]);
            if (!Number.isInteger(total)) throw new Error(`${url}: no size in Content-Range`);
            return total;
        },
        async read(url, start, endInclusive) {
            return new Uint8Array(await (await fetchRange(url, start, endInclusive)).arrayBuffer());
        },
    };
}
