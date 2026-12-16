import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Region } from '../../@types/skycells/Region';
import type { VisitRuleName } from '../../@types/skycells/visits/VisitRuleName';
import { VISIT_RULES } from '../../skycells.constants';

/**
 * Checks the parsed `regions.json` and returns its regions, throwing on the first bad entry.
 * Strict on `visit`: a typo such as "lastest" would otherwise fall back to the default rule unseen.
 */
export function parseRegions(json: unknown): Region[] {
    if (!Array.isArray(json)) throw new Error('regions: expected an array of regions');
    const names = new Set<string>();
    return json.map((entry, index) => {
        const { name, centre, radiusDeg, visit } = (entry ?? {}) as Record<keyof Region, unknown>;
        const fail = (why: string): never => {
            throw new Error(
                `regions[${index}]${typeof name === 'string' ? ` ${name}` : ''}: ${why}`,
            );
        };
        if (typeof name !== 'string' || !name) return fail('name must be a non-empty string');
        if (names.has(name)) return fail('duplicate name');
        names.add(name);
        if (!Array.isArray(centre) || centre.length !== 2 || !centre.every(Number.isFinite)) {
            return fail('centre must be [ra, dec] in degrees');
        }
        if (!Number.isFinite(radiusDeg) || (radiusDeg as number) <= 0) {
            return fail('radiusDeg must be a positive number');
        }
        if (
            visit !== undefined &&
            !(typeof visit === 'string' && Object.hasOwn(VISIT_RULES, visit))
        ) {
            return fail(`unknown visit rule ${JSON.stringify(visit)}`);
        }
        return {
            name,
            centre: centre as Vec2,
            radiusDeg: radiusDeg as number,
            ...(visit === undefined ? {} : { visit: visit as VisitRuleName }),
        };
    });
}
