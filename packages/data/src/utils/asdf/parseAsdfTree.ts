import { YAML_NUMBER } from './asdf.constants';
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

/** Reads the science block index, its shape and the TAN WCS shifted by `cropPx` onto the core. */
export function parseAsdfTree(yaml: string, cropPx: number): AsdfTree {
    const [source, rows, cols] = capture(
        yaml,
        /^ {2}data: !core\/ndarray-[\d.]+\n {4}source: (\d+)\n(?: {4}\w+: .*\n)*? {4}shape: \[(\d+), (\d+)\]/m,
        'roman.data',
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
        source: Number(source),
        shape: [Number(rows), Number(cols)] satisfies Vec2,
        wcs: {
            crval: vec('crval') as Vec2,
            crpix: [crpixX - cropPx, crpixY - cropPx],
            cd: [pc00 * cdelt0, pc10 * cdelt1, pc01 * cdelt0, pc11 * cdelt1],
        },
    };
}
