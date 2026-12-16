import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { describe, expect, it } from 'vitest';
import type { FilePlan } from '../../../../src/@types/mosaic/export/encoding/FilePlan';
import type { ExportFormat } from '../../../../src/@types/mosaic/export/ExportFormat';
import type { ExportPlan } from '../../../../src/@types/mosaic/export/ExportPlan';
import { encoderFor } from '../../../../src/utils/mosaic/export/encoding/encoderFor';
import { exportProblem } from '../../../../src/utils/mosaic/export/encoding/exportProblem';

const plan = (format: ExportFormat, size: Vec2): ExportPlan => ({
    format,
    level: 0,
    baseName: 'roman_t',
    frame: { centre: [10, 0], fovDeg: 0.01, rotationDeg: 0, size, dpr: 1 },
    stages: [{ kind: 'filter', filter: 'F062' }, { kind: 'composite' }],
    tilePx: 2048,
});
const file = (size: number): FilePlan => ({ name: 'f', size, fixed: [] });

describe('exportProblem', () => {
    it('refuses a TIFF of 2^32 bytes and passes one of 2^32 - 1', () => {
        const tiff = plan('tiffSet', [100, 100]);
        expect(exportProblem(tiff, [file(4294967296)])).toBe('fileTooLarge');
        expect(exportProblem(tiff, [file(4294967295)])).toBeNull();
    });

    it('passes the same 2^32-byte file as a PSB', () => {
        expect(exportProblem(plan('psb', [100, 100]), [file(4294967296)])).toBeNull();
    });

    it('refuses a frame edge over EXPORT_MAX_EDGE_PX, on either axis', () => {
        expect(exportProblem(plan('psb', [32769, 10]), [file(1)])).toBe('frameTooLarge');
        expect(exportProblem(plan('psb', [10, 32769]), [file(1)])).toBe('frameTooLarge');
        expect(exportProblem(plan('psb', [32768, 32768]), [file(1)])).toBeNull();
    });

    it('refuses a 32768 x 32768 TIFF set because its composite (6 B/px) passes 2^32 - 1, not its grey files (2 B/px)', () => {
        const size: Vec2 = [32768, 32768];
        const { files } = encoderFor(plan('tiffSet', size), []);
        const [grey, composite] = files;
        expect(grey.size).toBeLessThan(2 ** 32 - 1); // 2^31 B of pixels plus a header
        expect(composite.size).toBeGreaterThan(2 ** 32 - 1); // 6 * 2^30 B of pixels
        expect(exportProblem(plan('tiffSet', size), files)).toBe('fileTooLarge');
        expect(exportProblem(plan('psb', size), files)).toBeNull();
    });
});
