import { parseViewHash } from '../../packages/explorer/src/utils/sky/parseViewHash';
import { DEFAULT_DPR, DEFAULT_SIZE, DEFAULT_TIMEOUT_S, DEFAULT_URL } from './shot.constants';
import type { ShotOptions } from './@types/ShotOptions';

export const USAGE =
    'usage: npm run shot -- [ra=141.18&dec=26.75&fov=0.5] [--url URL] [--out FILE] ' +
    '[--size WxH] [--dpr N] [--png] [--timeout SECONDS]';

const VALUE_FLAGS = ['--url', '--out', '--size', '--dpr', '--timeout'];

function positive(flag: string, raw: string): number {
    const n = Number(raw);
    if (!(n > 0)) throw new Error(`${flag} must be a positive number (got '${raw}')\n${USAGE}`);
    return n;
}

function parseSize(raw: string): { width: number; height: number } {
    const match = /^(\d+)x(\d+)$/.exec(raw);
    if (!match || Number(match[1]) === 0 || Number(match[2]) === 0) {
        throw new Error(`--size must be WxH in CSS pixels (got '${raw}')\n${USAGE}`);
    }
    return { width: Number(match[1]), height: Number(match[2]) };
}

/** Argv (without node and script) to options; throws with the usage line on anything it cannot honour. */
export function parseShotArgs(argv: readonly string[]): ShotOptions {
    const values = new Map<string, string>();
    const links: string[] = [];
    let png = false;
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i]!;
        if (arg === '--png') png = true;
        else if (VALUE_FLAGS.includes(arg)) {
            const value = argv[++i];
            if (value === undefined || value.startsWith('--')) {
                throw new Error(`${arg} requires a value\n${USAGE}`);
            }
            values.set(arg, value);
        } else if (arg.startsWith('--')) throw new Error(`unknown flag '${arg}'\n${USAGE}`);
        else links.push(arg.replace(/^#/, ''));
    }
    if (links.length > 1) throw new Error(`one link at most (got ${links.length})\n${USAGE}`);
    const hash = links[0] ?? '';
    if (hash !== '' && parseViewHash(hash) === null) {
        throw new Error(`'${hash}' is not a view: want ra, dec (degrees) and fov\n${USAGE}`);
    }
    const url = values.get('--url') ?? DEFAULT_URL;
    if (/[?#]/.test(url)) throw new Error(`--url takes no query or hash (got '${url}')\n${USAGE}`);
    const out = values.get('--out');
    const outIsPng = out?.toLowerCase().endsWith('.png') ?? false;
    if (png && out !== undefined && !outIsPng) {
        throw new Error(`--png conflicts with --out '${out}': name the file .png\n${USAGE}`);
    }
    const rawDpr = values.get('--dpr');
    const rawTimeout = values.get('--timeout');
    return {
        hash,
        url: url.replace(/\/+$/, ''),
        out,
        ...parseSize(values.get('--size') ?? DEFAULT_SIZE),
        dpr: rawDpr === undefined ? DEFAULT_DPR : positive('--dpr', rawDpr),
        format: png || outIsPng ? 'png' : 'jpeg',
        timeoutMs:
            (rawTimeout === undefined ? DEFAULT_TIMEOUT_S : positive('--timeout', rawTimeout)) *
            1000,
    };
}
