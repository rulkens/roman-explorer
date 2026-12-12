/**
 * Vectors and matrices are `Vec2`-`Vec4` / `Mat2`-`Mat4` (packages/shared/src/@types/math), never
 * a raw `[number, number]` tuple: one name per shape keeps coordinate code greppable and lets a
 * vector grow semantics in one place. tsc treats the aliases and the literals as identical, so
 * only a sweep catches the literal. Tuple types of all-`number` elements, length 2-4, 9 or 16.
 */
import { SyntaxKind } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { parseOnlyProject } from '../helpers/conventions/parseOnlyProject';
import { sourceRoots } from '../helpers/conventions/sourceRoots';
import { walkFiles } from '../helpers/conventions/walkFiles';

/** file -> why it may hold a raw number tuple. Expected empty. */
const RAW_TUPLE_LEDGER: ReadonlyMap<string, string> = new Map();

const VECTOR_MATRIX_LENGTHS = new Set([2, 3, 4, 9, 16]);

const files = sourceRoots
    .flatMap((root) => walkFiles(root, ['.ts', '.tsx']))
    .filter((f) => !f.includes('/@types/math/'));

function offences(file: string): string[] {
    return parseOnlyProject
        .addSourceFileAtPath(file)
        .getDescendantsOfKind(SyntaxKind.TupleType)
        .filter(
            (t) =>
                VECTOR_MATRIX_LENGTHS.has(t.getElements().length) &&
                t.getElements().every((e) => e.getText() === 'number'),
        )
        .map((t) => `${file}:${t.getStartLineNumber()} ${t.getText()}`);
}

describe('no raw number tuples', () => {
    expect(files.length).toBeGreaterThan(0);

    it('vectors and matrices use Vec2-4 / Mat2-4', () => {
        const found = files.flatMap(offences);
        expect(found.filter((o) => !RAW_TUPLE_LEDGER.has(o.split(':')[0]))).toEqual([]);
        const stale = [...RAW_TUPLE_LEDGER.keys()].filter(
            (f) => !found.some((o) => o.startsWith(`${f}:`)),
        );
        expect(stale).toEqual([]);
    });
});
