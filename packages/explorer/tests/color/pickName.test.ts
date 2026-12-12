import { describe, expect, it } from 'vitest';
import { pickName } from '../../src/utils/color/pickName';

describe('pickName', () => {
    it('names a colour by value, not identity', () => {
        expect(pickName([0, 1, 1], 'A', 'O')).toBe('Cyan');
    });
    it('uses the given labels for auto and off, and blank for an unknown colour', () => {
        expect(pickName('auto', 'A', 'O')).toBe('A');
        expect(pickName('off', 'A', 'O')).toBe('O');
        expect(pickName([0.5, 0.5, 0.5], 'A', 'O')).toBe('');
    });
});
