import { expect, test } from 'vitest';
import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import { drawableLevel } from '../../src/services/mosaicOverlay/utils/drawableLevel';

const key = (level: number, cx: number): ChunkKey => ({ fileSetName: 'a', level, cx, cy: 0 });

function random(seed: number): () => number {
    let s = seed;
    return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

test('drawableLevel never yields two levels and falls back to the preview', () => {
    const next = random(7);
    for (let trial = 0; trial < 200; trial++) {
        const visible = Array.from({ length: 6 }, (_, l) =>
            Array.from({ length: Math.floor(next() * 4) }, (_, c) => key(l, c)),
        );
        const resident = new Set(visible.flat().filter(() => next() < 0.7));
        const has = (k: ChunkKey) => resident.has(k);
        const qualifies = (keys: ChunkKey[]) => keys.length > 0 && keys.every(has);
        const result = drawableLevel(visible, has);
        if (result === null) {
            expect(visible.some(qualifies)).toBe(false);
        } else {
            expect(qualifies(visible[result])).toBe(true);
            expect(visible.slice(0, result).some(qualifies)).toBe(false);
        }
    }
});
