/**
 * No type declarations in implementation files (.claude/rules/one-symbol-per-file.md): a `type`
 * alias, `interface` or inline object type (`x: { a: number }`) lives in an `@types/` folder, one
 * per file. Exceptions: a `.tsx` component's own `<FileName>Props`, and type arguments. tsc is
 * happy with types anywhere, so only a sweep keeps them findable by filename. Covers module level and types declared inside function bodies.
 */
import { basename } from 'node:path';
import { Node, SyntaxKind } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { parseOnlyProject } from '../helpers/conventions/parseOnlyProject';
import { sourceRoots } from '../helpers/conventions/sourceRoots';
import { walkFiles } from '../helpers/conventions/walkFiles';

/** file -> why it may declare types. Expected empty. */
const NO_INLINE_TYPES_LEDGER: ReadonlyMap<string, string> = new Map();

const files = sourceRoots
    .flatMap((root) => walkFiles(root, ['.ts', '.tsx']))
    .filter((f) => !f.endsWith('.d.ts') && !f.split('/').includes('@types'));

const isTypeArgument = (n: Node) => Node.isTypeReference(n.getParent());

function offences(file: string): string[] {
    const sf = parseOnlyProject.addSourceFileAtPath(file);
    const props = file.endsWith('.tsx') ? `${basename(file, '.tsx')}Props` : null;
    const insideProps = (n: Node) =>
        n.getFirstAncestor((a) => Node.isTypeAliasDeclaration(a) && a.getName() === props) !==
        undefined;
    const aliases = [
        ...sf.getDescendantsOfKind(SyntaxKind.TypeAliasDeclaration),
        ...sf.getDescendantsOfKind(SyntaxKind.InterfaceDeclaration),
    ]
        .filter((d) => d.getName() !== props)
        .map((d) => `${file}:${d.getStartLineNumber()} ${d.getName()}`);
    // Literals inside an alias are reported with the alias; a type argument (`Pick<X, { a: 1 }>`) is not an annotation.
    const literals = sf
        .getDescendantsOfKind(SyntaxKind.TypeLiteral)
        .filter(
            (t) =>
                t.getMembers().length > 0 &&
                t.getFirstAncestor(
                    (a) => Node.isTypeAliasDeclaration(a) || Node.isInterfaceDeclaration(a),
                ) === undefined &&
                !isTypeArgument(t) &&
                !insideProps(t),
        )
        .map((t) => `${file}:${t.getStartLineNumber()} inline object type`);
    return [...aliases, ...literals];
}

describe('no inline types', () => {
    expect(files.length).toBeGreaterThan(0);

    it('implementation files declare no types except a component Props', () => {
        const found = files.flatMap(offences);
        const unledgered = found.filter((o) => !NO_INLINE_TYPES_LEDGER.has(o.split(':')[0]));
        expect(unledgered).toEqual([]);
        const stale = [...NO_INLINE_TYPES_LEDGER.keys()].filter(
            (f) => !found.some((o) => o.startsWith(`${f}:`)),
        );
        expect(stale).toEqual([]);
    });
});
