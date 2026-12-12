import type { LevelStore } from '../../@types/devServer/LevelStore';
import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import type { LevelImage } from '../../@types/levels/LevelImage';
import type { LevelManifest } from '../../@types/levels/LevelManifest';
import { BLOCK_PREAMBLE_BYTES } from '../../utils/asdf/asdf.constants';
import { decodeLz4Chunks } from '../../utils/asdf/decodeLz4Chunks';
import { parseAsdfTree } from '../../utils/asdf/parseAsdfTree';
import { parseBlockHeader } from '../../utils/asdf/parseBlockHeader';
import { parseBlockIndex } from '../../utils/asdf/parseBlockIndex';
import { binLevel } from '../../utils/levels/binLevel';
import { chunkLevel } from '../../utils/levels/chunkLevel';
import { cropCore } from '../../utils/levels/cropCore';
import { cutEdges } from '../../utils/levels/cutEdges';
import { levelHistogram } from '../../utils/levels/levelHistogram';
import {
    CHUNK_PX,
    CORE_PX,
    CROP_PX,
    EDGE_BIN,
    GUTTER_PX,
    HISTOGRAM_LEVEL,
    LEVEL_COUNT,
    OVERLAP_PX,
    SOURCE_PX,
} from '../../utils/levels/levels.constants';
import { parseFileSetName } from '../../utils/parseFileSetName';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { COADD_BASE_URL, SOURCE_COMPRESSION, TAIL_BYTES } from './levels.constants';

/** Reads and decodes the science block `[start, end)`; the ~65 MB compressed bytes die with this frame. */
async function readSource(
    reader: RangeReader,
    url: string,
    start: number,
    end: number,
    shape: Vec2,
): Promise<LevelImage> {
    const bytes = await reader.read(url, start, end - 1);
    const header = parseBlockHeader(bytes);
    if (header.compression !== SOURCE_COMPRESSION)
        throw new Error(`${url}: science block is '${header.compression}', not lz4`);
    const [rows, cols] = shape;
    const from = BLOCK_PREAMBLE_BYTES + header.headerSize;
    const raw = decodeLz4Chunks(
        bytes.subarray(from, from + header.usedSize),
        rows * cols * Float32Array.BYTES_PER_ELEMENT,
    );
    return {
        width: cols,
        height: rows,
        data: new Float32Array(raw.buffer, raw.byteOffset, rows * cols),
    };
}

/** Edges, every level's chunks and the histogram; the 100 MB source and the levels die with this frame. */
function pyramidOf(full: LevelImage, fileSetName: string) {
    const edges = cutEdges(full, OVERLAP_PX, EDGE_BIN);
    const levels = [cropCore(full, CROP_PX)];
    while (levels.length < LEVEL_COUNT) levels.push(binLevel(levels[levels.length - 1]));
    return {
        edges,
        chunks: levels.flatMap((level, k) =>
            chunkLevel(level, fileSetName, k, CHUNK_PX, GUTTER_PX),
        ),
        histogram: levelHistogram(levels[HISTOGRAM_LEVEL]),
    };
}

/**
 * Range-reads one coadd's ASDF from MAST, builds its float pyramid and writes it to `store`.
 * The big buffers never sit in a local of this async function: V8 keeps a dead async local
 * alive across a later `await` (measured), which would pin 100 MB through the disk writes.
 * The block runs to the next one's offset, or to the file end when it is the last (the extra
 * index bytes are cut off by `usedSize`).
 */
export async function buildCoaddLevels(
    coadd: CoaddRef,
    reader: RangeReader,
    store: LevelStore,
): Promise<LevelManifest> {
    const { program, fileSetName } = coadd;
    const url = `${COADD_BASE_URL}/${program}/L3/${fileSetName}_coadd.asdf`;
    const size = await reader.size(url);
    const offsets = parseBlockIndex(
        await reader.read(url, Math.max(0, size - TAIL_BYTES), size - 1),
    );
    const tree = parseAsdfTree(
        new TextDecoder('latin1').decode(await reader.read(url, 0, offsets[0] - 1)),
        CROP_PX,
    );
    const [rows, cols] = tree.shape;
    if (rows !== SOURCE_PX || cols !== SOURCE_PX)
        throw new Error(`${fileSetName}: source is ${rows}x${cols}, not ${SOURCE_PX}x${SOURCE_PX}`);
    const end = offsets[tree.source + 1] ?? size;
    const { edges, chunks, histogram } = pyramidOf(
        await readSource(reader, url, offsets[tree.source], end, tree.shape),
        fileSetName,
    );
    const manifest: LevelManifest = {
        format: 'rx-levels',
        version: 1,
        coadd,
        filter: parseFileSetName(fileSetName).filter,
        corePx: CORE_PX,
        chunkPx: CHUNK_PX,
        gutterPx: GUTTER_PX,
        levels: LEVEL_COUNT,
        wcs: tree.wcs,
        histogram,
        edgeBin: EDGE_BIN,
    };
    await store.write(manifest, chunks, edges);
    return manifest;
}
