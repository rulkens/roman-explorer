import { describe, expect, it } from 'vitest';
import { withFilterOverride } from '../../../src/utils/processingRecipe/editor/withFilterOverride';

describe('withFilterOverride', () => {
    it('sets one field and keeps the filter’s other overrides and other filters', () => {
        const perFilter = { F158: { gain: 2 }, F213: { sky: 0.1 } };
        expect(withFilterOverride(perFilter, 'F158', 'sky', 0.3)).toEqual({
            F158: { gain: 2, sky: 0.3 },
            F213: { sky: 0.1 },
        });
    });

    it('drops the filter entry when its last override is cleared', () => {
        const cleared = withFilterOverride({ F158: { sky: 0.3 } }, 'F158', 'sky', undefined);
        expect(cleared).toEqual({});
        expect(Object.keys(cleared)).toEqual([]);
    });

    it('keeps a zero override: zero is a value, not a clear', () => {
        expect(withFilterOverride({}, 'F158', 'sky', 0)).toEqual({ F158: { sky: 0 } });
    });
});
