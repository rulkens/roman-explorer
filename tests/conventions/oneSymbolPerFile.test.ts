/**
 * One symbol per file (.claude/rules/one-symbol-per-file.md): a `utils/` file exports at most one
 * function, an `@types/` file at most one type alias. tsc is happy with ten in one file, so it
 * needs a sweep. Constants-only and zero-export (ambient) files pass: only a SECOND symbol is
 * the split that makes the filename stop predicting the symbol.
 */
import { SyntaxKind } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { exportedDeclarations } from '../helpers/conventions/exportedDeclarations';
import { isFunctionShaped } from '../helpers/conventions/isFunctionShaped';
import { typeFiles, utilsFiles } from '../helpers/conventions/utilsFunctionSweepFiles';

/** file -> why it may hold more. Expected empty. */
const ONE_SYMBOL_LEDGER: ReadonlyMap<string, string> = new Map();

function offence(file: string, isType: boolean): string | null {
    const exported = [...exportedDeclarations(file).entries()];
    if (isType) {
        if (
            exported.length <= 1 &&
            exported.every(([, d]) =>
                d.every((n) => n.getKind() === SyntaxKind.TypeAliasDeclaration),
            )
        )
            return null;
        return `exports ${exported.map(([name]) => name).join(', ')}; an @types file holds one type alias`;
    }
    const functions = exported.filter(([, d]) => d.some(isFunctionShaped)).map(([name]) => name);
    return functions.length > 1 ? `exports ${functions.join(', ')}` : null;
}

describe('one symbol per file', () => {
    expect(utilsFiles.length).toBeGreaterThan(0);
    expect(typeFiles.length).toBeGreaterThan(0);

    it('utils files export at most one function, @types files one type alias', () => {
        const offences = [
            ...utilsFiles.map((f) => [f, offence(f, false)] as const),
            ...typeFiles.map((f) => [f, offence(f, true)] as const),
        ].filter((entry): entry is readonly [string, string] => entry[1] !== null);
        const unledgered = offences.filter(([f]) => !ONE_SYMBOL_LEDGER.has(f));
        expect(unledgered.map(([f, why]) => `${f} ${why}`)).toEqual([]);
        const stale = [...ONE_SYMBOL_LEDGER.keys()].filter((f) => !offences.some(([o]) => o === f));
        expect(stale).toEqual([]);
    });
});
