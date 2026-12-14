/**
 * Runs in the page (imported through Vite by gpuCheck.ts): the output pass's histogram and clip overlay, through the
 * overlay's own outputBindGroup, encodeOutput, createHistogramCount and createHistogramReadback (`outputOnto`), onto
 * rgba8unorm. The display target holds HISTOGRAM_QUADRANTS at the finish identity, opacity 1, no saturation; the
 * counts arrive through the readback's own `markDrawn`, `poll` (the count pass) and `subscribe`, as the frame loop's do.
 */
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import type { ClipInspect } from '../../../../../packages/explorer/src/@types/overlay/histogram/ClipInspect';
import type { OutputHistogram } from '../../../../../packages/explorer/src/@types/overlay/histogram/OutputHistogram';
import { initGpu } from '../../../../../packages/explorer/src/services/gpu/initGpu';
import type { createHistogramReadback } from '../../../../../packages/explorer/src/services/mosaicOverlay/gpu/histogramReadback';
import { packDisplay } from '../../../../../packages/explorer/src/services/mosaicOverlay/utils/packDisplay';
import {
    CLIP_INSPECT_OFF,
    HISTOGRAM_LEVELS,
} from '../../../../../packages/explorer/src/utils/mosaic/histogram/histogram.constants';
import type { CheckPipelines } from '../../../@types/CheckPipelines';
import type { GpuCheckResult } from '../../../@types/GpuCheckResult';
import {
    CHECK_BYTES_FORMAT,
    CHECK_DISPLAY,
    CHECK_OPACITY,
    READBACK_ROW_BYTES,
} from '../../../gpuCheck.constants';
import { checkPipelines } from '../../harness/checkPipelines';
import { gpuBuffer } from '../../harness/gpuBuffer';
import { outputOnto } from '../../harness/output/outputOnto';
import { readTexture } from '../../harness/readTexture';
import {
    HISTOGRAM_BOTH_BYTES,
    HISTOGRAM_BOTH_INSPECT,
    HISTOGRAM_BOTH_PICTURE,
    HISTOGRAM_CHANNELS,
    HISTOGRAM_EXPECTED_CLIP,
    HISTOGRAM_EXPECTED_TOTAL,
    HISTOGRAM_QUADRANT_LEVELS,
    HISTOGRAM_QUADRANT_PX,
    HISTOGRAM_QUADRANTS,
    HISTOGRAM_QUADRANTS_ACROSS,
    HISTOGRAM_TARGET_SIZE,
    HISTOGRAM_TIMEOUT_MS,
    HISTOGRAM_TINT_CASES,
    HISTOGRAM_UNTINTED_BYTES,
} from './histogramCheck.constants';

const quadrantOf = (i: number, j: number) =>
    Math.floor(j / HISTOGRAM_QUADRANT_PX) * HISTOGRAM_QUADRANTS_ACROSS +
    Math.floor(i / HISTOGRAM_QUADRANT_PX);

/** The next histogram `readback` emits, or null when none comes within HISTOGRAM_TIMEOUT_MS. */
const nextHistogram = (readback: ReturnType<typeof createHistogramReadback>) =>
    new Promise<OutputHistogram | null>((resolve) => {
        const timer = setTimeout(() => resolve(null), HISTOGRAM_TIMEOUT_MS);
        const unsubscribe = readback.subscribe((histogram) => {
            clearTimeout(timer);
            unsubscribe();
            resolve(histogram);
        });
    });

/** `picture(i, j)` (display-linear rgb, coverage) through the output pass with `inspect` onto a `size` target: each
 * pixel's rgba bytes, row-major, and the histogram its readback emits after one poll. */
async function drawOutput(
    device: GPUDevice,
    pipelines: CheckPipelines,
    size: Vec2,
    picture: (i: number, j: number) => Vec4,
    inspect: ClipInspect,
) {
    const [width, height] = size;
    const texture = (texel: (i: number, j: number) => Vec4, label: string) => {
        const data = new Float32Array(width * height * 4);
        for (let j = 0; j < height; j++)
            for (let i = 0; i < width; i++) data.set(texel(i, j), (j * width + i) * 4);
        const made = device.createTexture({
            label,
            size,
            format: 'rgba32float',
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        });
        device.queue.writeTexture({ texture: made }, data, { bytesPerRow: width * 16 }, size);
        return made;
    };
    const screen = {
        display: texture(picture, 'gpucheck-display-target'),
        luminance: texture(() => [0, 0, 0, 0], 'gpucheck-luminance-target'),
    };
    const displayRow = gpuBuffer(
        device,
        packDisplay(CHECK_DISPLAY, CHECK_OPACITY, inspect, []).display,
        GPUBufferUsage.UNIFORM,
        'gpucheck-display-row',
    );
    const target = device.createTexture({
        label: 'gpucheck-output-target',
        size,
        format: CHECK_BYTES_FORMAT,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const encoder = device.createCommandEncoder({ label: 'gpucheck-histogram-encoder' });
    const { readback, encodeCount } = outputOnto(
        device,
        encoder,
        pipelines,
        displayRow,
        screen,
        target,
    );
    const emitted = nextHistogram(readback);
    device.queue.submit([encoder.finish()]);
    readback.markDrawn();
    readback.poll(performance.now(), encodeCount);
    const histogram = await emitted;
    const rows = new Uint8Array(await readTexture(device, target));
    const pixels: Vec4[][] = Array.from({ length: height }, (_, j) =>
        Array.from({ length: width }, (_, i) => {
            const at = j * READBACK_ROW_BYTES + i * 4;
            return [rows[at], rows[at + 1], rows[at + 2], rows[at + 3]];
        }),
    );
    return { pixels, histogram };
}

/** The pixels that differ from their quadrant's `bytes`, as "(i, j) r,g,b,a"; empty when all match. */
const wrongPixels = (pixels: Vec4[][], bytes: Vec4[]) =>
    pixels.flatMap((row, j) =>
        row
            .map((texel, i) => ({ texel, i, want: bytes[quadrantOf(i, j)] }))
            .filter(({ texel, want }) => texel.some((b, k) => b !== want[k]))
            .map(({ texel, i }) => `(${i}, ${j}) ${texel.join(',')}`),
    );

/** Each channel's bins as "channel {level: count …}", the non-zero ones only. */
const describeBins = (bins: OutputHistogram['bins']) =>
    HISTOGRAM_CHANNELS.map((channel) => {
        const counted = bins[channel].flatMap((n, level) => (n ? [`${level}: ${n}`] : []));
        return `${channel} {${counted.join(', ')}}`;
    }).join(' ');

const emptyBins = () => {
    const zeros = () => new Array<number>(HISTOGRAM_LEVELS).fill(0);
    return { red: zeros(), green: zeros(), blue: zeros() };
};

/** Bins per channel from counted quadrants' hand levels, each quadrant HISTOGRAM_QUADRANT_PX² pixels. */
const expectedBins = () => {
    const bins = emptyBins();
    HISTOGRAM_QUADRANT_LEVELS.forEach((levels) =>
        HISTOGRAM_CHANNELS.forEach((channel, k) => {
            if (levels) bins[channel][levels[k]] += HISTOGRAM_QUADRANT_PX ** 2;
        }),
    );
    return bins;
};

/** Every bin, the total and both shares exactly histogram-known-counts'; null when they hold, else what differs. */
const countsProblem = (histogram: OutputHistogram | null): string | null => {
    if (!histogram) return `no histogram emitted within ${HISTOGRAM_TIMEOUT_MS} ms`;
    const want = expectedBins();
    const binsMatch = HISTOGRAM_CHANNELS.every((c) =>
        want[c].every((n, level) => histogram.bins[c][level] === n),
    );
    const { total, clip } = histogram;
    if (
        binsMatch &&
        total === HISTOGRAM_EXPECTED_TOTAL &&
        clip.shadows === HISTOGRAM_EXPECTED_CLIP.shadows &&
        clip.highlights === HISTOGRAM_EXPECTED_CLIP.highlights
    )
        return null;
    return `total ${total}, clip ${clip.shadows}/${clip.highlights}, ${describeBins(histogram.bins)}; expected total ${HISTOGRAM_EXPECTED_TOTAL}, ${describeBins(want)}`;
};

/** The covered pixels' bytes (alpha > 0: the no-data early return writes 0) counted per channel by level. */
const binsOfPixels = (pixels: Vec4[][]) => {
    const bins = emptyBins();
    pixels.flat().forEach((texel) => {
        if (texel[3] === 0) return;
        HISTOGRAM_CHANNELS.forEach((channel, k) => (bins[channel][texel[k]] += 1));
    });
    return bins;
};

/** The five histogram cases; a WGSL or validation error fails them all. */
export async function histogramCheck(): Promise<GpuCheckResult[]> {
    const { device } = await initGpu(document.createElement('canvas'));
    device.pushErrorScope('validation');
    const pipelines = checkPipelines(device, CHECK_BYTES_FORMAT);
    const quadrants = (i: number, j: number) => HISTOGRAM_QUADRANTS[quadrantOf(i, j)];
    const draw = (inspect: ClipInspect) =>
        drawOutput(device, pipelines, HISTOGRAM_TARGET_SIZE, quadrants, inspect);
    const plain = await draw(CLIP_INSPECT_OFF);
    const tinted: Awaited<ReturnType<typeof drawOutput>>[] = [];
    for (const { inspect } of HISTOGRAM_TINT_CASES) tinted.push(await draw(inspect));
    const both = await drawOutput(
        device,
        pipelines,
        [1, 1],
        () => HISTOGRAM_BOTH_PICTURE,
        HISTOGRAM_BOTH_INSPECT,
    );
    const error = await device.popErrorScope();

    const counted = binsOfPixels(plain.pixels);
    const untinted = wrongPixels(plain.pixels, HISTOGRAM_UNTINTED_BYTES);
    const known = countsProblem(plain.histogram);
    const results: GpuCheckResult[] = [
        {
            name: 'histogram-known-counts',
            pass: known === null && untinted.length === 0,
            detail:
                known ??
                (untinted.length
                    ? `untinted bytes off: ${untinted.join('; ')}`
                    : `total ${HISTOGRAM_EXPECTED_TOTAL}, ${describeBins(plain.histogram!.bins)}`),
        },
        {
            name: 'histogram-matches-target',
            pass:
                plain.histogram !== null &&
                HISTOGRAM_CHANNELS.every((c) =>
                    counted[c].every((n, level) => plain.histogram!.bins[c][level] === n),
                ),
            detail: `target ${describeBins(counted)}; bins ${plain.histogram ? describeBins(plain.histogram.bins) : 'none'}`,
        },
        ...HISTOGRAM_TINT_CASES.map(({ name, bytes, countsKept }, k) => {
            const wrong = wrongPixels(tinted[k].pixels, bytes);
            const counts = countsKept ? countsProblem(tinted[k].histogram) : null;
            return {
                name,
                pass: wrong.length === 0 && counts === null,
                detail:
                    [wrong.length ? `bytes off: ${wrong.join('; ')}` : '', counts ?? '']
                        .filter(Boolean)
                        .join('; ') ||
                    `quadrants (${bytes.map((b) => b.join(',')).join(') (')})${countsKept ? ', bins unchanged' : ''}`,
            };
        }),
        {
            name: 'clip-tint-both-highlights-win',
            pass: both.pixels[0][0].every((b, k) => b === HISTOGRAM_BOTH_BYTES[k]),
            detail: `bytes (${both.pixels[0][0].join(', ')}), expected (${HISTOGRAM_BOTH_BYTES.join(', ')})`,
        },
    ];
    return error
        ? results.map(({ name }) => ({ name, pass: false, detail: error.message }))
        : results;
}
