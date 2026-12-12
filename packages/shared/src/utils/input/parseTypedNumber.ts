import type { TypedNumber } from '../../@types/input/TypedNumber';

import { COMPLETE, INCOMPLETE } from './input.constants';

export function parseTypedNumber(text: string): TypedNumber {
    const trimmed = text.trim();
    if (INCOMPLETE.test(trimmed)) return 'incomplete';
    return COMPLETE.test(trimmed) ? Number(trimmed) : 'invalid';
}
