import { describe, expect, it } from 'vitest';
import { previewUrl } from '../../src/utils/mosaic/previewUrl';

describe('previewUrl', () => {
    it('builds the MAST preview URL', () => {
        expect(previewUrl(1020, 'r01020_p_v04003001005001_142p27x59y40_f158')).toBe(
            'https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1020/L3/r01020_p_v04003001005001_142p27x59y40_f158_preview.png',
        );
    });
});
