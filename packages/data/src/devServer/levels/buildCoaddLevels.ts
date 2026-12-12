import type { LevelStore } from '../../@types/devServer/LevelStore';
import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { CoreAndEdges } from '../../@types/devServer/CoreAndEdges';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import type { Histogram } from '../../@types/levels/Histogram';
import type { LevelChunk } from '../../@types/levels/LevelChunk';
import type { LevelImage } from '../../@types/levels/LevelImage';
import type { LevelManifest } from '../../@types/levels/LevelManifest';
import { BLOCK_PREAMBLE_BYTES } from '../../utils/asdf/asdf.constants';
import { decodeLz4Chunks } from '../../utils/asdf/decodeLz4Chunks';
import { parseAsdfTree } from '../../utils/asdf/parseAsdfTree';
import { parseBlockHeader } from '../../utils/asdf/parseBlockHeader';
import { parseBlockIndex } from '../../utils/asdf/parseBlockIndex';
import { binLevel } from '../../utils/levels/binLevel';
import { chunkLevel } from '../../utils/levels/chunkLevel';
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
import { cropCore } from '../../utils/source/cropCore';
import { saturatedPixels } from '../../utils/source/saturatedPixels';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { COADD_BASE_URL, SOURCE_COMPRESSION, TAIL_BYTES } from './levels.constants';

/** Decodes the science block's lz4 chunks into the full source image. */
function decodeSource(bytes: Uint8Array, url: string, shape: Vec2): LevelImage {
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

/** The science block `[start, end)`, decoded; the ~65 MB compressed bytes die at this return. */
async function readFull(
    reader: RangeReader,
    url: string,
    start: number,
    end: number,
    shape: Vec2,
): Promise<LevelImage> {
    return decodeSource(await reader.read(url, start, end - 1), url, shape);
}

/**
 * Core and edges of the science block, saturated cores +Infinity (NaN stays no data); the 100 MB source dies
 * at this return, before any level exists. Saturation is found over the whole source, so a core the crop line
 * cuts is still enclosed, and white on both sides of the seam.
 */
async function readSource(
    reader: RangeReader,
    url: string,
    start: number,
    end: number,
    shape: Vec2,
): Promise<CoreAndEdges> {
    const full = await readFull(reader, url, start, end, shape);
    for (const p of saturatedPixels(full)) full.data[p] = Infinity;
    return { core: cropCore(full, CROP_PX), edges: cutEdges(full, OVERLAP_PX, EDGE_BIN) };
}

/** Chunks each level as it is binned, keeping only the one the next `binLevel` reads. */
function pyramidOf(source: CoreAndEdges, fileSetName: string) {
    const chunks: LevelChunk[] = [];
    let histogram: Histogram | undefined;
    let level = source.core;
    for (let k = 0; k < LEVEL_COUNT; k++) {
        if (k > 0) level = binLevel(level);
        chunks.push(...chunkLevel(level, fileSetName, k, CHUNK_PX, GUTTER_PX));
        if (k === HISTOGRAM_LEVEL) histogram = levelHistogram(level);
    }
    return { edges: source.edges, chunks, histogram: histogram! };
}

/**
 * Range-reads one coadd's ASDF from MAST, builds its float pyramid and writes it to `store`.
 * Each big buffer is born and dies inside one helper frame: interpreted V8 keeps a dead local,
 * an argument or a destructuring temp alive until its frame returns (measured), so a buffer
 * held here would stay pinned through the disk writes. `source.core` is the one exception: the
 * argument slot keeps it for `pyramidOf`'s run.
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
    if (offsets[tree.source] === undefined)
        throw new Error(`${fileSetName}: the block index lists no block ${tree.source}`);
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
