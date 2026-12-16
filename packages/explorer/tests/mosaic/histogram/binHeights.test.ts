import { expect, test } from 'vitest';
import { binHeights } from '../../../src/utils/mosaic/histogram/binHeights';
import { histogramOf } from './histogramOf';

test('binHeights is the square root of each count over the tallest interior bin', () => {
    const heights = binHeights(
        histogramOf({ red: { 10: 100 }, green: { 20: 25 }, blue: { 30: 1 } }),
    );
    expect(heights.red[10]).toBeCloseTo(1, 6);
    expect(heights.green[20]).toBeCloseTo(0.5, 6);
    expect(heights.blue[30]).toBeCloseTo(0.1, 6);
});

test('binHeights leaves the end bins out of the peak and caps them at full height', () => {
    const heights = binHeights(
        histogramOf({ red: { 0: 10000, 10: 100, 255: 400 }, green: { 50: 25 } }),
    );
    expect(heights.red[0]).toBe(1);
    expect(heights.red[10]).toBe(1);
    expect(heights.red[255]).toBe(1);
    expect(heights.green[50]).toBeCloseTo(0.5, 6);
});

test('binHeights scales by the tallest end bin when every pixel clips', () => {
    const heights = binHeights(histogramOf({ red: { 0: 9 }, green: { 255: 4 } }));
    expect(heights.red[0]).toBe(1);
    expect(heights.green[255]).toBeCloseTo(0.6667, 4);
});

test('binHeights of an empty histogram is all zeros', () => {
    const heights = binHeights(histogramOf({}));
    for (const channel of [heights.red, heights.green, heights.blue]) {
        expect(channel.every((height) => height === 0)).toBe(true);
    }
});
