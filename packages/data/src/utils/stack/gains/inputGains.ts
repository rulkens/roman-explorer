import type { InputGains } from '../../../@types/gains/InputGains';
import { gainKeyOf } from './gainKeyOf';

export function inputGains(
    inputs: readonly string[],
    table: Readonly<Record<string, number>>,
): InputGains {
    const missing = new Set<string>();
    const gains = inputs.map((member) => {
        const key = gainKeyOf(member);
        const gain = table[key];
        if (gain === undefined) missing.add(key);
        return gain ?? 1;
    });
    return { gains, missing: [...missing] };
}
