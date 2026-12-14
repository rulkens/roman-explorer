import type { BlockHeader } from '../../@types/asdf/BlockHeader';
import type { BuildLogger } from '../../@types/devServer/BuildLogger';
import type { BuildReporter } from '../../@types/devServer/BuildReporter';
import type { LevelStore } from '../../@types/devServer/LevelStore';
import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { CoreAndEdges } from '../../@types/devServer/CoreAndEdges';
import type { SourceBlock } from '../../@types/devServer/SourceBlock';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import type { Histogram } from '../../@types/levels/Histogram';
import type { LevelChunk } from '../../@types/levels/LevelChunk';
import type { LevelImage } from '../../@types/levels/LevelImage';
import type { LevelManifest } from '../../@types/levels/LevelManifest';
import type { SigmaGrid } from '../../@types/levels/SigmaGrid';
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
    CROP_PX,
    EDGE_BIN,
    GUTTER_PX,
    HISTOGRAM_LEVEL,
    LEVEL_BUILD_FIELDS,
    LEVEL_COUNT,
    OVERLAP_PX,
    SOURCE_PX,
} from '../../utils/levels/levels.constants';
import { SIGMA_GRID, SIGMA_MIN_COUNT, SIGMA_SAMPLE_MAX } from '../../utils/noise/noise.constants';
import { sigmaGrid } from '../../utils/noise/sigmaGrid';
import { parseFileSetName } from '../../utils/skycells/parseFileSetName';
import { cropCore } from '../../utils/source/cropCore';
import { fillHoles } from '../../utils/source/fillHoles';
import { markHoles } from '../../utils/source/markHoles';
import { skyFloor } from '../../utils/source/skyFloor';
import {
    HOLE_FLOOR_SIGMAS,
    HOLE_RULES,
    MASK_FILLED,
    MASK_SATURATED,
    SKY_SAMPLE_STRIDE,
} from '../../utils/source/source.constants';
import { blockMd5 } from './blockMd5';
import { COADD_BASE_URL, SOURCE_COMPRESSION, TAIL_BYTES } from './levels.constants';

/** Throws when the used bytes' MD5 differs from the header's; a block without one only logs. */
function verifyBlock(
    used: Uint8Array,
    header: BlockHeader,
    block: SourceBlock,
    logger: BuildLogger,
) {
    const { fileSetName, index } = block;
    if (!header.checksum) {
        logger.warn(`levels: ${fileSetName} block ${index} has no checksum`);
        return;
    }
    const expected = Buffer.from(header.checksum).toString('hex');
    const actual = blockMd5(used);
    if (actual !== expected)
        throw new Error(
            `${fileSetName}: block ${index} MD5 mismatch (header ${expected}, read ${actual}); the download is corrupt`,
        );
}

/** Verifies the science block, then decodes its lz4 chunks into the full source image. */
function decodeSource(bytes: Uint8Array, block: SourceBlock, logger: BuildLogger): LevelImage {
    const header = parseBlockHeader(bytes);
    if (header.compression !== SOURCE_COMPRESSION)
        throw new Error(`${block.fileSetName}: science block is '${header.compression}', not lz4`);
    const [rows, cols] = block.shape;
    const from = BLOCK_PREAMBLE_BYTES + header.headerSize;
    const used = bytes.subarray(from, from + header.usedSize);
    verifyBlock(used, header, block, logger);
    const raw = decodeLz4Chunks(used, rows * cols * Float32Array.BYTES_PER_ELEMENT);
    return {
        width: cols,
        height: rows,
        data: new Float32Array(raw.buffer, raw.byteOffset, rows * cols),
    };
}

/** The science block, decoded; the ~100 MB compressed bytes die at this return. */
async function readFull(
    reader: RangeReader,
    block: SourceBlock,
    logger: BuildLogger,
    report: BuildReporter,
): Promise<LevelImage> {
    const total = block.end - block.start;
    report.read(0, total);
    const bytes = await reader.read(block.url, block.start, block.end - 1, (read) =>
        report.read(read, total),
    );
    report.stage('verify');
    return decodeSource(bytes, block, logger);
}

/**
 * Marks and fills `full`'s holes in place and returns the mask. Not inline in `readSource`: a loop in
 * an async function's frame runs 2.5 times slower (measured), and this one walks 25 M px.
 */
function holePass(full: LevelImage, block: SourceBlock, logger: BuildLogger): Uint8Array {
    const floor = skyFloor(full.data, SKY_SAMPLE_STRIDE, HOLE_FLOOR_SIGMAS);
    const mask = markHoles(full, HOLE_RULES, floor);
    fillHoles(full, mask);
    let filled = 0;
    let saturated = 0;
    // Indexed: a for-of over the 25 M px mask takes five times as long.
    for (let p = 0; p < mask.length; p++) {
        if (mask[p] & MASK_FILLED) filled++;
        if (mask[p] & MASK_SATURATED) saturated++;
    }
    logger.info(`levels: ${block.fileSetName} filled ${filled} px, ${saturated} px saturated`);
    return mask;
}

/**
 * Core and edges of the science block after the hole pass: small holes filled, cores over the cap +Infinity,
 * other NaN no data. The 100 MB source and its mask die at this return, before any level exists. Holes are
 * found over the whole source, so a core the crop line cuts is still enclosed, and alike on both sides of the seam.
 */
async function readSource(
    reader: RangeReader,
    block: SourceBlock,
    logger: BuildLogger,
    report: BuildReporter,
): Promise<CoreAndEdges> {
    const full = await readFull(reader, block, logger, report);
    report.stage('mask');
    const mask = holePass(full, block, logger);
    report.stage('crop');
    return {
        core: cropCore({ ...full, mask }, CROP_PX),
        edges: cutEdges(full, OVERLAP_PX, EDGE_BIN),
    };
}

/**
 * Measures each level as it is binned and chunks those from `finestLevel` up, keeping only the
 * level the next `binLevel` reads. Each level's σ is measured on its own pixels: drizzle
 * correlates neighbours, so σ_0 / 2^k would come out too small.
 */
function pyramidOf(
    source: CoreAndEdges,
    fileSetName: string,
    finestLevel: number,
    report: BuildReporter,
) {
    report.stage('bin');
    const chunks: LevelChunk[] = [];
    const sigma: SigmaGrid = { cells: SIGMA_GRID, levels: [] };
    let sigmaMs = 0;
    let histogram: Histogram | undefined;
    let level = source.core;
    for (let k = 0; k < LEVEL_COUNT; k++) {
        if (k > 0) level = binLevel(level);
        if (k >= finestLevel)
            chunks.push(...chunkLevel(level, fileSetName, k, CHUNK_PX, GUTTER_PX));
        if (k === HISTOGRAM_LEVEL) histogram = levelHistogram(level);
        const started = performance.now();
        sigma.levels.push(sigmaGrid(level, SIGMA_GRID, SIGMA_SAMPLE_MAX, SIGMA_MIN_COUNT));
        sigmaMs += performance.now() - started;
    }
    return { edges: source.edges, chunks, histogram: histogram!, sigma, sigmaMs };
}

/**
 * Range-reads one coadd's ASDF from MAST, builds its float pyramid and writes it to `store`.
 * Each big buffer is born and dies inside one helper frame: interpreted V8 keeps a dead local,
 * an argument or a destructuring temp alive until its frame returns (measured), so a buffer
 * held here would stay pinned through the disk writes. `source.core` is the one exception: the
 * argument slot keeps it for `pyramidOf`'s run.
 * The block runs to the next one's offset, or to the file end when it is the last (the extra
 * index bytes are cut off by `usedSize`).
 * `report` hears each stage as it starts; `bin` runs on through the disk write.
 * Levels finer than `finestLevel` are measured for the manifest but never chunked or written.
 */
export async function buildCoaddLevels(
    coadd: CoaddRef,
    reader: RangeReader,
    store: LevelStore,
    logger: BuildLogger,
    report: BuildReporter,
    finestLevel = 0,
): Promise<LevelManifest> {
    const { program, fileSetName } = coadd;
    report.stage('source');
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
    const block: SourceBlock = {
        url,
        fileSetName,
        index: tree.source,
        start: offsets[tree.source],
        end: offsets[tree.source + 1] ?? size,
        shape: tree.shape,
    };
    const { edges, chunks, histogram, sigma, sigmaMs } = pyramidOf(
        await readSource(reader, block, logger, report),
        fileSetName,
        finestLevel,
        report,
    );
    logger.info(`levels: ${fileSetName} σ grids ${sigmaMs.toFixed(0)} ms`);
    const manifest: LevelManifest = {
        ...LEVEL_BUILD_FIELDS,
        coadd,
        filter: parseFileSetName(fileSetName).filter,
        wcs: tree.wcs,
        histogram,
        sigma,
    };
    await store.write(manifest, chunks, edges);
    return manifest;
}
