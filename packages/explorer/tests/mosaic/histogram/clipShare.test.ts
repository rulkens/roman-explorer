import { expect, test } from 'vitest';
import { clipShare } from '../../../src/utils/mosaic/histogram/clipShare';

test('clipShare reads none, a trace and one decimal', () => {
    expect(clipShare(0)).toBe('0 %');
    expect(clipShare(0.0004)).toBe('<0.1 %');
    expect(clipShare(0.001)).toBe('0.1 %');
    expect(clipShare(0.0123)).toBe('1.2 %');
    expect(clipShare(1)).toBe('100.0 %');
});
