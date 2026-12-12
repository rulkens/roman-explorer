import { expect, test } from 'vitest';
import { normaliseMoc } from '../../src/utils/coverage/normaliseMoc';

test('normaliseMoc collapses four siblings into their parent', () => {
    expect(normaliseMoc([8, 9, 10, 11], 3)).toEqual({ 2: [2] });
});

test('normaliseMoc leaves three siblings alone', () => {
    expect(normaliseMoc([8, 9, 10], 3)).toEqual({ 3: [8, 9, 10] });
});

test('normaliseMoc collapses recursively and keeps the leftovers at their own order', () => {
    const sixteen = Array.from({ length: 16 }, (_, i) => 16 + i); // order-3 children of parents 4..7
    expect(normaliseMoc([...sixteen, 100], 3)).toEqual({ 1: [1], 3: [100] });
});
