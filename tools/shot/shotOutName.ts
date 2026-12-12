import type { ShotOptions } from './@types/ShotOptions';
import { SHOT_DIR } from './shot.constants';

const pad = (n: number) => String(n).padStart(2, '0');

/** `shots/shot-20261212-143005.jpg` (local time), or the explicit `--out`. */
export function shotOutName(options: Pick<ShotOptions, 'out' | 'format'>, now: Date): string {
    if (options.out !== undefined) return options.out;
    const day = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    return `${SHOT_DIR}/shot-${day}-${time}.${options.format === 'png' ? 'png' : 'jpg'}`;
}
