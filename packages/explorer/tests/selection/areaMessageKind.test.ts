import { describe, expect, it } from 'vitest';
import { areaMessageKind } from '../../src/utils/selection/areaMessageKind';

describe('areaMessageKind', () => {
    it('never calls an area empty while its skycells are still loading or failed to load', () => {
        expect(areaMessageKind('loading', 0)).toBe('loading');
        expect(areaMessageKind('error', 0)).toBe('error');
    });

    it('states emptiness only for a ready area with nothing in it', () => {
        expect(areaMessageKind('ready', 0)).toBe('empty');
        expect(areaMessageKind('idle', 0)).toBe('empty');
    });

    it('says nothing when there are skycells to describe', () => {
        expect(areaMessageKind('ready', 3)).toBeNull();
        expect(areaMessageKind('idle', 1)).toBeNull();
    });

    it('too wide wins over any count', () => {
        expect(areaMessageKind('tooWide', 0)).toBe('tooWide');
    });
});
