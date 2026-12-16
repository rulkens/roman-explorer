/**
 * Module-level constants live in `<thing>.constants.ts` (.claude/rules/constants.md), never in
 * the module that uses them: the knobs of a feature are then findable in one file. An offence is
 * a top-level `const` whose name is SCREAMING_SNAKE_CASE or whose value is a literal, array,
 * object or `as const` (empty `[]`/`{}` and objects of `new` instances are mutable state, not constants). Runtime instances (slices, `new Map()` caches, contexts, functions) and
 * destructuring are exempt. tsc cannot see where a constant lives.
 */
import { Node, SyntaxKind, VariableDeclarationKind } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { parseOnlyProject } from '../helpers/conventions/parseOnlyProject';
import { sourceRoots } from '../helpers/conventions/sourceRoots';
import { walkFiles } from '../helpers/conventions/walkFiles';

/** file -> why it may hold a constant. Only names a framework reads by name. */
const CONSTANTS_LEDGER: ReadonlyMap<string, string> = new Map([
    [
        'packages/website/src/content.config.ts',
        'Astro reads the `collections` export from this file by name, so it cannot move to a constants file',
    ],
]);

const VALUE_KINDS = new Set([
    SyntaxKind.StringLiteral,
    SyntaxKind.NumericLiteral,
    SyntaxKind.NoSubstitutionTemplateLiteral,
    SyntaxKind.TemplateExpression,
    SyntaxKind.TrueKeyword,
    SyntaxKind.FalseKeyword,
    SyntaxKind.NullKeyword,
    SyntaxKind.RegularExpressionLiteral,
    SyntaxKind.ObjectLiteralExpression,
    SyntaxKind.ArrayLiteralExpression,
    SyntaxKind.PrefixUnaryExpression,
]);
const INSTANCE_KINDS = new Set([
    SyntaxKind.ArrowFunction,
    SyntaxKind.FunctionExpression,
    SyntaxKind.NewExpression,
    SyntaxKind.ClassExpression,
]);

const files = sourceRoots
    .flatMap((root) => walkFiles(root, ['.ts', '.tsx']))
    .filter((f) => !f.endsWith('.constants.ts') && !f.endsWith('.d.ts') && !f.includes('/@types/'));

function unwrap(node: Node): Node {
    return Node.isAsExpression(node) ||
        Node.isSatisfiesExpression(node) ||
        Node.isParenthesizedExpression(node) ||
        Node.isNonNullExpression(node)
        ? unwrap(node.getExpression())
        : node;
}

/** `[]`, `{}` or an object of fresh instances under a lowercase name is mutable state, not a constant. */
function isMutableContainer(node: Node): boolean {
    if (Node.isArrayLiteralExpression(node)) return node.getElements().length === 0;
    return (
        Node.isObjectLiteralExpression(node) &&
        node
            .getProperties()
            .every(
                (p) =>
                    Node.isPropertyAssignment(p) &&
                    (INSTANCE_KINDS.has(unwrap(p.getInitializerOrThrow()).getKind()) ||
                        isMutableContainer(unwrap(p.getInitializerOrThrow()))),
            )
    );
}

function offences(file: string): string[] {
    return parseOnlyProject
        .addSourceFileAtPath(file)
        .getVariableStatements()
        .filter((s) => s.getDeclarationKind() === VariableDeclarationKind.Const)
        .flatMap((s) => s.getDeclarations())
        .filter((d) => {
            const init = d.getInitializer();
            if (!Node.isIdentifier(d.getNameNode()) || init === undefined) return false;
            const kind = unwrap(init).getKind();
            if (INSTANCE_KINDS.has(kind) || isMutableContainer(unwrap(init))) return false;
            return VALUE_KINDS.has(kind) || /^[A-Z][A-Z0-9_]+$/.test(d.getName());
        })
        .map((d) => `${file}:${d.getStartLineNumber()} ${d.getName()}`);
}

describe('constants in constants files', () => {
    expect(files.length).toBeGreaterThan(0);

    it('module-level constants live in *.constants.ts', () => {
        const found = files.flatMap(offences);
        expect(found.filter((o) => !CONSTANTS_LEDGER.has(o.split(':')[0]))).toEqual([]);
        const stale = [...CONSTANTS_LEDGER.keys()].filter(
            (f) => !found.some((o) => o.startsWith(`${f}:`)),
        );
        expect(stale).toEqual([]);
    });
});
