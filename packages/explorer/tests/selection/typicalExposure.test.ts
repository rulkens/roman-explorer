import { describe, expect, it } from 'vitest';
import { typicalExposure } from '../../src/utils/selection/typicalExposure';
import { cell } from './areaPanel.helpers';

describe('typicalExposure', () => {
    it('is the median over every filter entry', () => {
        const cells = [cell('A', { F106: 100, F158: 300 }), cell('B', { F158: 200, F213: 1000 })];
        expect(typicalExposure(cells)).toBe(250);
    });
});
