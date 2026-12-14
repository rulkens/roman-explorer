import { describe, expect, it } from 'vitest';
import { moveCurveKnot } from '../../../src/utils/processingRecipe/editor/moveCurveKnot';

const IDENTITY = [0, 0.25, 0.5, 0.75, 1];

describe('moveCurveKnot', () => {
    it('holds a knot at its neighbours', () => {
        expect(moveCurveKnot(IDENTITY, 2, 0.9)[2]).toBe(0.75);
        expect(moveCurveKnot(IDENTITY, 2, 0.1)[2]).toBe(0.25);
    });

    it('holds the end knots within 0 and 1', () => {
        expect(moveCurveKnot(IDENTITY, 0, -0.5)[0]).toBe(0);
        expect(moveCurveKnot(IDENTITY, 4, 1.5)[4]).toBe(1);
    });

    it('rounds to the knot decimals', () => {
        expect(moveCurveKnot(IDENTITY, 1, 0.25 + 0.01)[1]).toBe(0.26);
    });

    it('stays ordered beside a neighbour finer than the decimals', () => {
        // Rounding to 3 decimals lifts 0.4996 to 0.5 and drops 0.5004 to 0.5: each crosses its neighbour unclamped.
        expect(moveCurveKnot([0, 0.25, 0.4996, 0.75, 1], 1, 0.4996)[1]).toBe(0.4996);
        expect(moveCurveKnot([0, 0.5004, 0.6, 0.75, 1], 2, 0.5001)[2]).toBe(0.5004);
    });
});
