import type { BuildLogger } from '../../@types/devServer/BuildLogger';
import type { BuildReporter } from '../../@types/devServer/BuildReporter';
import type { LevelStore } from '../../@types/devServer/LevelStore';
import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { CoreAndEdges } from '../../@types/devServer/CoreAndEdges';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import type { Histogram } from '../../@types/levels/Histogram';
import type { LevelChunk } from '../../@types/levels/LevelChunk';
import type { LevelImage } from '../../@types/levels/LevelImage';
import type { LevelManifest } from '../../@types/levels/LevelManifest';
import type { SigmaGrid } from '../../@types/levels/SigmaGrid';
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
    LEVEL_COUNT,
    OVERLAP_PX,
} from '../../utils/levels/levels.constants';
import { SIGMA_GRID, SIGMA_MIN_COUNT, SIGMA_SAMPLE_MAX } from '../../utils/noise/noise.constants';
import { sigmaGrid } from '../../utils/noise/sigmaGrid';
import { parseFileSetName } from '../../utils/skycells/parseFileSetName';
import { cropCore } from '../../utils/source/cropCore';
import { fillHoles } from '../../utils/source/fillHoles';
import { LEVEL_BUILD_FIELDS } from './cache/levelBuild.constants';
import { markHoles } from '../../utils/source/markHoles';
import { skyFloor } from '../../utils/source/skyFloor';
import {
    HOLE_FLOOR_SIGMAS,
    HOLE_RULES,
    MASK_FILLED,
    MASK_SATURATED,
    SKY_SAMPLE_STRIDE,
} from '../../utils/source/source.constants';
import { stackVisits } from '../visits/stackVisits';

/**
 * Marks and fills `full`'s holes in place and returns the mask. Not inline in `readSource`: a loop in
 * an async function's frame runs 2.5 times slower (measured), and this one walks 25 M px.
 */
function holePass(full: LevelImage, fileSetName: string, logger: BuildLogger): Uint8Array {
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
    logger.info(`levels: ${fileSetName} filled ${filled} px, ${saturated} px saturated`);
    return mask;
}

/**
 * Core and edges of the visits' stacked science image after the hole pass: small holes filled, cores over the cap +Infinity,
 * other NaN no data, with the tree's WCS. The 100 MB source and its mask die at this return, before any
 * level exists. Holes are found over the whole source, so a core the crop line cuts is still enclosed, and alike
 * on both sides of the seam.
 */
async function readSource(
    visits: CoaddRef[],
    reader: RangeReader,
    logger: BuildLogger,
    report: BuildReporter,
): Promise<CoreAndEdges> {
    const { image: full, wcs } = await stackVisits(visits, reader, logger, report);
    report.stage('mask');
    const mask = holePass(full, visits[0].fileSetName, logger);
    report.stage('crop');
    return {
        core: cropCore({ ...full, mask }, CROP_PX),
        edges: cutEdges(full, OVERLAP_PX, EDGE_BIN),
        wcs,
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
    return { edges: source.edges, wcs: source.wcs, chunks, histogram: histogram!, sigma, sigmaMs };
}

/**
 * Range-reads the visits' ASDFs from MAST, stacks them, builds the float pyramid and writes it to `store`.
 * `visits[0]` is the pair's coadd (its folder and the manifest's `coadd`); `visits` is stamped into the manifest.
 * Each big buffer is born and dies inside one helper frame: interpreted V8 keeps a dead local,
 * an argument or a destructuring temp alive until its frame returns (measured), so a buffer
 * held here would stay pinned through the disk writes. `source.core` is the one exception: the
 * argument slot keeps it for `pyramidOf`'s run.
 * `report` hears each stage as it starts; `bin` runs on through the disk write.
 * Levels finer than `finestLevel` are measured for the manifest but never chunked or written.
 */
export async function buildCoaddLevels(
    visits: CoaddRef[],
    reader: RangeReader,
    store: LevelStore,
    logger: BuildLogger,
    report: BuildReporter,
    finestLevel = 0,
): Promise<LevelManifest> {
    const [coadd] = visits;
    const { fileSetName } = coadd;
    report.stage('source');
    const { edges, wcs, chunks, histogram, sigma, sigmaMs } = pyramidOf(
        await readSource(visits, reader, logger, report),
        fileSetName,
        finestLevel,
        report,
    );
    logger.info(`levels: ${fileSetName} σ grids ${sigmaMs.toFixed(0)} ms`);
    const manifest: LevelManifest = {
        ...LEVEL_BUILD_FIELDS,
        coadd,
        filter: parseFileSetName(fileSetName).filter,
        wcs,
        histogram,
        sigma,
        visits: visits.map((visit) => visit.fileSetName),
    };
    await store.write(manifest, chunks, edges);
    return manifest;
}
