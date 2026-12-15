import type { BuildLogger } from '../../@types/devServer/BuildLogger';
import type { BuildReporter } from '../../@types/devServer/BuildReporter';
import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import type { LevelImage } from '../../@types/levels/LevelImage';
import type { SkySamples } from '../../@types/stack/SkySamples';
import type { StackedSource } from '../../@types/stack/StackedSource';
import type { VisitBlocks } from '../../@types/stack/VisitBlocks';
import type { VisitOffsets } from '../../@types/stack/VisitOffsets';
import type { VisitScience } from '../../@types/stack/VisitScience';
import type { VisitStack } from '../../@types/stack/VisitStack';
import { SMALL_HOLE_MAX_PX } from '../../utils/source/source.constants';
import { addVisit } from '../../utils/stack/addVisit';
import { featherWeights } from '../../utils/stack/featherWeights';
import { divideByGain } from '../../utils/stack/gains/divideByGain';
import { DETECTOR_GAINS } from '../../utils/stack/gains/gains.constants';
import { inputGains } from '../../utils/stack/gains/inputGains';
import { skyOffsets } from '../../utils/stack/skyOffsets';
import { skySamples } from '../../utils/stack/skySamples';
import {
    BLEND_MARGIN_PX,
    SCIENCE_ARRAYS,
    SKY_MATCH_MIN_SAMPLES,
    SKY_MATCH_STRIDE,
    STACK_ARRAYS,
} from '../../utils/stack/stack.constants';
import { stackedImage } from '../../utils/stack/stackedImage';
import { decodeVisitBlock } from './decodeVisitBlock';
import { f32View } from './f32View';
import { readVisitBlocks } from './readVisitBlocks';
import { verifyVisitBlock } from './verifyVisitBlock';
import { visitScience } from './visitScience';

/** The visit's science with each input's gain divided out (`gains` by context input), so the sky match sees it too. */
function gainedScience(visit: VisitBlocks, gains: readonly number[]): VisitScience {
    const science = visitScience(visit);
    divideByGain(science, gains);
    return science;
}

/**
 * Pass 1 for one visit: every block's MD5 checked (the only check), and its samples with their input
 * combinations. The decoded data and context die at this return.
 */
function samplesOf(visit: VisitBlocks, gains: readonly number[], logger: BuildLogger): SkySamples {
    for (const array of STACK_ARRAYS) verifyVisitBlock(visit, array, logger);
    const { data, context, planes } = gainedScience(visit, gains);
    return skySamples(data, context, planes, SKY_MATCH_STRIDE);
}

/** Pass 2 for one visit: decoded, its weight feathered, added to `stack`. Its ~300 MB die at this return. */
function addDecoded(
    stack: VisitStack,
    visit: VisitBlocks,
    gains: readonly number[],
    offsets: VisitOffsets,
) {
    const { data, context, planes } = gainedScience(visit, gains);
    const image: LevelImage = { width: stack.width, height: stack.height, data };
    const weight = f32View(decodeVisitBlock(visit, 'weight'));
    featherWeights(image, weight, BLEND_MARGIN_PX, SMALL_HOLE_MAX_PX);
    addVisit(stack, image.data, weight, context, planes, offsets);
}

/** Both passes over the visits' compressed blocks, which die when this returns. */
function stackBlocks(
    visits: VisitBlocks[],
    gains: number[][],
    logger: BuildLogger,
    report: BuildReporter,
): LevelImage {
    const samples = visits.map((visit, i) => {
        const sampled = samplesOf(visit, gains[i], logger);
        report.step(i + 1, visits.length);
        return sampled;
    });
    report.stage('stack');
    const { visits: offsets, components } = skyOffsets(samples, SKY_MATCH_MIN_SAMPLES);
    const listed = visits.map(({ coadd }, i) => {
        const combos = [...offsets[i].combos].map(([key, o]) => `${key}: ${o.toFixed(3)}`);
        return `${coadd.fileSetName} {${combos.join(', ')}}`;
    });
    logger.info(
        `levels: stacking ${visits.length} visits in ${components} component(s), offsets ${listed.join('; ')}`,
    );
    const [rows, cols] = visits[0].tree.shape;
    const stack: VisitStack = {
        width: cols,
        height: rows,
        sum: new Float32Array(rows * cols),
        weight: new Float32Array(rows * cols),
    };
    visits.forEach((visit, i) => {
        addDecoded(stack, visit, gains[i], offsets[i]);
        report.step(i + 1, visits.length);
    });
    return stackedImage(stack);
}

/**
 * The stacked science image of `visits`, before the hole pass, read in two passes: every visit's blocks
 * are read and sampled (`verify`), then one offset per input combination is solved and each visit is decoded again,
 * feathered and added (`stack`). The compressed blocks stay in memory between the passes, ~123 MB a visit:
 * the network is the scarcer of the two. One visit reads its science and context and stacks nothing.
 * Every visit's inputs are divided by their committed gains first (`DETECTOR_GAINS`).
 */
export async function stackVisits(
    visits: CoaddRef[],
    reader: RangeReader,
    logger: BuildLogger,
    report: BuildReporter,
): Promise<StackedSource> {
    const blocks = await readVisitBlocks(
        visits,
        reader,
        report,
        visits.length === 1 ? SCIENCE_ARRAYS : STACK_ARRAYS,
    );
    const gained = blocks.map(({ tree }) => inputGains(tree.inputs, DETECTOR_GAINS.gains));
    const missing = new Set(gained.flatMap(({ missing }) => missing));
    if (missing.size)
        logger.info(`levels: ${visits[0].fileSetName} no gain for ${[...missing].join(', ')}`);
    const gains = gained.map(({ gains }) => gains);
    report.stage('verify');
    const { shape, wcs } = blocks[0].tree;
    if (blocks.length > 1) return { image: stackBlocks(blocks, gains, logger, report), wcs };
    for (const array of SCIENCE_ARRAYS) verifyVisitBlock(blocks[0], array, logger);
    const image = {
        width: shape[1],
        height: shape[0],
        data: gainedScience(blocks[0], gains[0]).data,
    };
    report.stage('stack');
    return { image, wcs };
}
