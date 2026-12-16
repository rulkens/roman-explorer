import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { describe, expect, it } from 'vitest';
import { planExport } from '../../../src/utils/mosaic/export/planExport';

const BOX: Vec2[] = [
    [9.95, -0.05],
    [10.05, -0.05],
    [10.05, 0.05],
    [9.95, 0.05],
];
const MIX = ['F062', 'F106', 'F158'];

describe('planExport', () => {
    it('stages are the unskipped filters in mix order, then the composite', () => {
        const plan = planExport(
            { level: 0, format: 'tiffSet', skipped: ['F106'] },
            BOX,
            1.5e-5,
            MIX,
        );
        expect(plan.stages).toEqual([
            { kind: 'filter', filter: 'F062' },
            { kind: 'filter', filter: 'F158' },
            { kind: 'composite' },
        ]);
    });

    it('an ra a hair under 360 names the file 0.0000', () => {
        // Symmetric about ra 359.99996 (-0.00004), so the centre sits there and at dec 20.0000.
        const near360: Vec2[] = [
            [359.98996, 19.99],
            [0.00996, 19.99],
            [0.00996, 20.01],
            [359.98996, 20.01],
        ];
        const plan = planExport({ level: 2, format: 'tiffSet', skipped: [] }, near360, 1.5e-5, MIX);
        expect(plan.baseName).toBe('roman_0.0000_+20.0000_L2');
    });

    it('skipping every filter leaves the composite', () => {
        const plan = planExport({ level: 0, format: 'psb', skipped: [...MIX] }, BOX, 1.5e-5, MIX);
        expect(plan.stages).toEqual([{ kind: 'composite' }]);
    });
});
