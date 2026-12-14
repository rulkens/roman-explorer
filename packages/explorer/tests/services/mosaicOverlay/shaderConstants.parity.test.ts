/**
 * `?static` linking injects nothing from TS, so every TS-owned value a shader reads is a hand
 * mirror; this pins each one to its TS export, and pins `lib/constants.wesl` to hold only mirrors.
 * The .wesl is read as text from `process.cwd()` (the repo root under the root vitest config).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MASK_SATURATED } from '@roman-explorer/data/utils/source/source.constants';
import { GUTTER_PX } from '@roman-explorer/data/utils/levels/levels.constants';
import {
    CHROMA_SNR_CAP,
    COLORMAP_CODES,
    COMBINE_CODES,
    CURVE_CODES,
    HISTOGRAM_CLIP_WORDS,
    HISTOGRAM_TILE_PX,
    HISTOGRAM_WORDS,
    LUMA,
    SAT_FEATHER_PX,
    SAT_FULL_PX,
    SOFTEN_CODES,
} from '../../../src/services/mosaicOverlay/mosaicOverlay.constants';
import {
    COVERAGE_FULL,
    COVERAGE_LOW,
    LOCAL_CONTRAST_PAD_SIGMAS,
} from '../../../src/utils/display/frame/frame.constants';
import {
    CLIP_INSPECT_BITS,
    CLIP_TINTS,
    HISTOGRAM_LEVELS,
} from '../../../src/utils/mosaic/histogram/histogram.constants';
import { PROBE_WORKGROUP } from '../../../../../tools/gpuCheck/gpuCheck.constants';

const SHADERS = 'packages/explorer/src/services/mosaicOverlay/shaders';
const CONSTANTS = 'lib/constants.wesl';
const PROBE = 'probes/projectionProbe.wesl';
const NUMBER = String.raw`-?\d+(?:\.\d+)?(?:e[-+]?\d+)?[uif]?`;
const DECLARATION = new RegExp(
    String.raw`const\s+(\w+)\s*(?::\s*\w+)?\s*=\s*(vec3f\(\s*${NUMBER}\s*,\s*${NUMBER}\s*,\s*${NUMBER}\s*\)|${NUMBER})\s*;`,
    'g',
);

const rows: [weslFile: string, name: string, tsValue: number | readonly number[]][] = [
    [CONSTANTS, 'MASK_SATURATED', MASK_SATURATED],
    [CONSTANTS, 'GUTTER_PX', GUTTER_PX],
    [CONSTANTS, 'SAT_FULL_PX', SAT_FULL_PX],
    [CONSTANTS, 'SAT_FEATHER_PX', SAT_FEATHER_PX],
    [CONSTANTS, 'LUMA', LUMA],
    [CONSTANTS, 'CHROMA_SNR_CAP', CHROMA_SNR_CAP],
    [CONSTANTS, 'COVERAGE_LOW', COVERAGE_LOW],
    [CONSTANTS, 'COVERAGE_FULL', COVERAGE_FULL],
    [CONSTANTS, 'LOCAL_CONTRAST_PAD_SIGMAS', LOCAL_CONTRAST_PAD_SIGMAS],
    [CONSTANTS, 'CURVE_LINEAR', CURVE_CODES.linear],
    [CONSTANTS, 'CURVE_LOG', CURVE_CODES.log],
    [CONSTANTS, 'COMBINE_LUPTON', COMBINE_CODES.lupton],
    [CONSTANTS, 'COMBINE_SCREEN', COMBINE_CODES.screen],
    [CONSTANTS, 'COLORMAP_AFMHOT', COLORMAP_CODES.afmhot],
    [CONSTANTS, 'COLORMAP_GREY', COLORMAP_CODES.grey],
    [CONSTANTS, 'SOFTEN_NOISE', SOFTEN_CODES.noise],
    [CONSTANTS, 'HISTOGRAM_LEVELS', HISTOGRAM_LEVELS],
    [CONSTANTS, 'HISTOGRAM_WORDS', HISTOGRAM_WORDS],
    [CONSTANTS, 'HISTOGRAM_SHADOWS_WORD', HISTOGRAM_CLIP_WORDS.shadows],
    [CONSTANTS, 'HISTOGRAM_HIGHLIGHTS_WORD', HISTOGRAM_CLIP_WORDS.highlights],
    [CONSTANTS, 'CLIP_INSPECT_SHADOWS', CLIP_INSPECT_BITS.shadows],
    [CONSTANTS, 'CLIP_INSPECT_HIGHLIGHTS', CLIP_INSPECT_BITS.highlights],
    [CONSTANTS, 'CLIP_TINT_SHADOWS', CLIP_TINTS.shadows],
    [CONSTANTS, 'CLIP_TINT_HIGHLIGHTS', CLIP_TINTS.highlights],
    [CONSTANTS, 'HISTOGRAM_TILE_PX', HISTOGRAM_TILE_PX],
    [PROBE, 'PROBE_WORKGROUP', PROBE_WORKGROUP],
];

/** name -> value of every `const NAME(: type)? = <literal>;` in `file`; a vec3f becomes its three numbers. */
const readWeslConsts = (file: string): Map<string, number | number[]> => {
    const text = readFileSync(join(process.cwd(), SHADERS, file), 'utf-8');
    return new Map(
        [...text.matchAll(DECLARATION)].map(([, name, literal]) => {
            const numbers = literal!.match(new RegExp(NUMBER, 'g'))!.map(parseFloat);
            return [name!, literal!.startsWith('vec3f') ? numbers.slice(1) : numbers[0]!];
        }),
    );
};

const readWeslConst = (file: string, name: string) => readWeslConsts(file).get(name);

describe('TS ↔ WESL constant parity', () => {
    it.each(rows)('each mirrored WESL constant equals its TS export: %s %s', (file, name, ts) => {
        expect(readWeslConst(file, name), `${file}: ${name}`).toEqual(ts);
    });

    it('lib/constants.wesl declares nothing without a parity row', () => {
        const mirrored = new Set(
            rows.filter(([file]) => file === CONSTANTS).map(([, name]) => name),
        );
        const orphans = [...readWeslConsts(CONSTANTS).keys()].filter((name) => !mirrored.has(name));
        expect(orphans).toEqual([]);
    });
});
