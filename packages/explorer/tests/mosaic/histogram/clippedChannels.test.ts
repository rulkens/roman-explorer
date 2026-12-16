import { expect, test } from 'vitest';
import { clippedChannels } from '../../../src/utils/mosaic/histogram/clippedChannels';
import { histogramOf } from './histogramOf';

test('clippedChannels reads level 0 for shadows and level 255 for highlights', () => {
    const histogram = histogramOf({ red: { 0: 2 }, green: { 255: 1 }, blue: { 128: 5 } });
    expect(clippedChannels(histogram, 'shadows')).toEqual({
        red: true,
        green: false,
        blue: false,
    });
    expect(clippedChannels(histogram, 'highlights')).toEqual({
        red: false,
        green: true,
        blue: false,
    });
});
