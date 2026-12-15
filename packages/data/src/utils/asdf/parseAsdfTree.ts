import { VISIT_ARRAY_BYTEORDER, VISIT_ARRAY_DATATYPES, YAML_NUMBER } from './asdf.constants';
import { CONTEXT_PLANE_BITS } from '../stack/context/context.constants';
import type { VisitArray } from '../../@types/asdf/VisitArray';
import type { AsdfTree } from '../../@types/asdf/AsdfTree';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** First capture of `pattern` in `text`, or an error naming `what` (the head is multi-MB, so no YAML parser). */
function capture(text: string, pattern: RegExp, what: string): string[] {
    const match = pattern.exec(text);
    if (!match) throw new Error(`ASDF tree: ${what} not found`);
    return match.slice(1);
}

function numbers(text: string): number[] {
    return text.split(',').map(Number);
}

/** The `roman.<name>` ndarray entry's fields; throws unless its datatype and byte order are what the decode assumes. */
function arrayFields(yaml: string, name: VisitArray): Map<string, string> {
    const [block] = capture(
        yaml,
        new RegExp(`^ {2}${name}: !core/ndarray-[\\d.]+\\n((?: {4}\\w+: .*\\n)+)`, 'm'),
        `roman.${name}`,
    );
    const fields = new Map([...block.matchAll(/^ {4}(\w+): (.*)$/gm)].map((m) => [m[1], m[2]]));
    // The decoders read the bytes as little-endian; anything else would decode to noise.
    for (const [key, wanted] of [
        ['datatype', VISIT_ARRAY_DATATYPES[name]],
        ['byteorder', VISIT_ARRAY_BYTEORDER],
    ]) {
        if (fields.get(key) !== wanted)
            throw new Error(`ASDF tree: roman.${name} ${key} is ${fields.get(key)}, not ${wanted}`);
    }
    return fields;
}

/**
 * `meta.resample.members`, in order: member i is context id i (romancal adds the inputs in index
 * order and appends each name as it goes). A flow sequence that wraps over lines, so split on
 * commas, not lines. `members: []` counts as not found. Each skipped line has one way to match, so
 * a miss fails fast.
 */
function resampleMembers(yaml: string, planes: number): string[] {
    const [list] = capture(
        yaml,
        /^ {4}resample:\n(?: {6}.*\n)*? {6}members: \[([^\]\s][^\]]*)\]/m,
        'meta.resample.members',
    );
    const members = list.split(',').map((name) => name.trim());
    // The layout guard: an older romancal (the data's) or a newer one must give one bit per member.
    if (
        members.length <= CONTEXT_PLANE_BITS * (planes - 1) ||
        members.length > CONTEXT_PLANE_BITS * planes
    )
        throw new Error(
            `ASDF tree: ${members.length} members do not fill ${planes} context plane(s)`,
        );
    return members;
}

const blockOf = (fields: Map<string, string>, name: VisitArray) =>
    Number(capture(fields.get('source') ?? '', /^(\d+)$/, `roman.${name} source`)[0]);

/**
 * Reads the block index of the science array and of each other of `arrays`, the science shape,
 * the context's planes and inputs (0 and [] unless asked for) and the TAN WCS shifted by `cropPx`
 * onto the core. Throws unless each array read is little-endian in the type the build decodes, and
 * the weight and context cover the science image. An array not asked for is not looked at: a
 * one-visit build reads only the data and
 * context (SCIENCE_ARRAYS).
 */
export function parseAsdfTree(
    yaml: string,
    cropPx: number,
    arrays: readonly VisitArray[],
): AsdfTree {
    const data = arrayFields(yaml, 'data');
    const [rows, cols] = capture(data.get('shape') ?? '', /^\[(\d+), (\d+)\]$/, 'roman.data shape');
    const blocks: AsdfTree['blocks'] = { data: blockOf(data, 'data') };
    let planes = 0;
    let inputs: string[] = [];
    if (arrays.includes('weight')) {
        const weight = arrayFields(yaml, 'weight');
        if (weight.get('shape') !== data.get('shape'))
            throw new Error(
                `ASDF tree: roman.weight shape ${weight.get('shape')} is not ${data.get('shape')}`,
            );
        blocks.weight = blockOf(weight, 'weight');
    }
    if (arrays.includes('context')) {
        const context = arrayFields(yaml, 'context');
        const [k] = capture(
            context.get('shape') ?? '',
            new RegExp(`^\\[(\\d+), ${rows}, ${cols}\\]$`),
            `roman.context shape [k, ${rows}, ${cols}]`,
        );
        [planes, blocks.context] = [Number(k), blockOf(context, 'context')];
        inputs = resampleMembers(yaml, planes);
    }
    const wcsStart = yaml.indexOf('fitswcs_imaging');
    if (wcsStart < 0) throw new Error('ASDF tree: fitswcs_imaging not found');
    const wcsBlock = yaml.slice(wcsStart);
    const vec = (key: string): number[] =>
        numbers(
            capture(
                wcsBlock,
                new RegExp(
                    `^ +${key}: !core/ndarray-[\\d.]+\\n +data: \\[(${YAML_NUMBER}(?:, ${YAML_NUMBER})*)\\]`,
                    'm',
                ),
                key,
            )[0],
        );
    const [pc00, pc01, pc10, pc11] = numbers(
        capture(
            wcsBlock,
            new RegExp(
                `^ +pc: [^\\n]*\\n +data:\\n +- \\[(${YAML_NUMBER}, ${YAML_NUMBER})\\]\\n +- \\[(${YAML_NUMBER}, ${YAML_NUMBER})\\]`,
                'm',
            ),
            'pc',
        ).join(','),
    );
    const [cdelt0, cdelt1] = vec('cdelt');
    const [crpixX, crpixY] = vec('crpix');
    return {
        blocks,
        contextPlanes: planes,
        inputs,
        shape: [Number(rows), Number(cols)] satisfies Vec2,
        wcs: {
            crval: vec('crval') as Vec2,
            crpix: [crpixX - cropPx, crpixY - cropPx],
            cd: [pc00 * cdelt0, pc10 * cdelt1, pc01 * cdelt0, pc11 * cdelt1],
        },
    };
}
