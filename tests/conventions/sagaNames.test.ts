/**
 * Every named generator in packages/explorer/src ends in `Saga` (.claude/rules/sagas.md), so a
 * `call(x)` or `fork(x)` reads as a saga at the call site and a plain function is never mistaken
 * for one. tsc does not care about names. Module-level and nested generators both count;
 * anonymous generators passed inline to fork/takeEvery are exempt.
 */
import { Node, SyntaxKind } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { parseOnlyProject } from '../helpers/conventions/parseOnlyProject';
import { walkFiles } from '../helpers/conventions/walkFiles';

/** file -> why it may name a generator without the suffix. Expected empty. */
const SAGA_NAMES_LEDGER: ReadonlyMap<string, string> = new Map();

const files = walkFiles('packages/explorer/src', ['.ts', '.tsx']);

function offences(file: string): string[] {
    const sf = parseOnlyProject.addSourceFileAtPath(file);
    const named = [
        ...sf.getDescendantsOfKind(SyntaxKind.FunctionDeclaration).map((f) => [f, f.getName()]),
        ...sf.getDescendantsOfKind(SyntaxKind.FunctionExpression).map((f) => {
            const parent = f.getParent();
            return [f, Node.isVariableDeclaration(parent) ? parent.getName() : f.getName()];
        }),
    ] as const;
    return named
        .filter(([f, name]) => f.isGenerator() && name !== undefined && !name.endsWith('Saga'))
        .map(([f, name]) => `${file}:${f.getStartLineNumber()} ${name}`);
}

describe('saga names', () => {
    expect(files.length).toBeGreaterThan(0);

    it('named generator functions end in Saga', () => {
        const found = files.flatMap(offences);
        expect(found.filter((o) => !SAGA_NAMES_LEDGER.has(o.split(':')[0]))).toEqual([]);
        const stale = [...SAGA_NAMES_LEDGER.keys()].filter(
            (f) => !found.some((o) => o.startsWith(`${f}:`)),
        );
        expect(stale).toEqual([]);
    });
});
