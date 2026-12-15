import { GAIN_MAX_LOG_RATIO } from './gains.constants';

/** The keys whose solved gain lies further than `bound` from 1 in ln: no real detector gain does. */
export function implausibleGains(
    gains: Record<string, number>,
    bound = GAIN_MAX_LOG_RATIO,
): string[] {
    return Object.keys(gains).filter((key) => !(Math.abs(Math.log(gains[key])) <= bound));
}
