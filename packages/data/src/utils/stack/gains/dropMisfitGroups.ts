import { GAIN_MAX_LOG_RATIO } from './gains.constants';

/**
 * The gains of every group whose keys all lie within `bound` of 1 in ln, and each other group as its
 * sorted keys: one key past the bound means the group's edges fit no set of gains (likely a colour
 * term), so none of its gains is trusted. A NaN gain drops its group too.
 */
export function dropMisfitGroups(
    gains: Record<string, number>,
    groupOf: Record<string, number>,
    bound = GAIN_MAX_LOG_RATIO,
) {
    const keys = Object.keys(gains);
    const bad = new Set(
        keys.filter((key) => !(Math.abs(Math.log(gains[key])) <= bound)).map((key) => groupOf[key]),
    );
    const kept = Object.fromEntries(
        keys.filter((key) => !bad.has(groupOf[key])).map((key) => [key, gains[key]]),
    );
    const misfits = [...bad].map((group) => keys.filter((key) => groupOf[key] === group).sort());
    return { gains: kept, misfits };
}
