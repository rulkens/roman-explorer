import { VISIT_ARRAY_BYTEORDER, VISIT_ARRAY_DATATYPES, YAML_NUMBER } from './asdf.constants';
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

const blockOf = (fields: Map<string, string>, name: VisitArray) =>
    Number(capture(fields.get('source') ?? '', /^(\d+)$/, `roman.${name} source`)[0]);

/**
 * Reads the block index of the science, weight and context arrays, their shape, the context's planes and the
 * TAN WCS shifted by `cropPx` onto the core. Throws unless each array is little-endian in the type the build
 * decodes, and the weight and context cover the science image.
 */
export function parseAsdfTree(yaml: string, cropPx: number): AsdfTree {
    const data = arrayFields(yaml, 'data');
    const weight = arrayFields(yaml, 'weight');
    const context = arrayFields(yaml, 'context');
    const [rows, cols] = capture(data.get('shape') ?? '', /^\[(\d+), (\d+)\]$/, 'roman.data shape');
    if (weight.get('shape') !== data.get('shape'))
        throw new Error(
            `ASDF tree: roman.weight shape ${weight.get('shape')} is not ${data.get('shape')}`,
        );
    const [planes] = capture(
        context.get('shape') ?? '',
        new RegExp(`^\\[(\\d+), ${rows}, ${cols}\\]$`),
        `roman.context shape [k, ${rows}, ${cols}]`,
    );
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
        blocks: {
            data: blockOf(data, 'data'),
            weight: blockOf(weight, 'weight'),
            context: blockOf(context, 'context'),
        },
        contextPlanes: Number(planes),
        shape: [Number(rows), Number(cols)] satisfies Vec2,
        wcs: {
            crval: vec('crval') as Vec2,
            crpix: [crpixX - cropPx, crpixY - cropPx],
            cd: [pc00 * cdelt0, pc10 * cdelt1, pc01 * cdelt0, pc11 * cdelt1],
        },
    };
}
