/**
 * Every exported type opens with a multi-line doc comment (comments.md, "Types"): what it is on the
 * first line, then one fact per line. A type file has no other documentation, and tsc is happy with
 * none, so only a sweep keeps it. Covers `@types/` files, `.d.ts` module blocks and a component's
 * exported Props. The doc must sit directly above the declaration: a module header separated from
 * it by the imports documents the file, not the type.
 */
import { SyntaxKind } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { parseOnlyProject } from '../helpers/conventions/parseOnlyProject';
import { sourceRoots } from '../helpers/conventions/sourceRoots';
import { walkFiles } from '../helpers/conventions/walkFiles';

const files = sourceRoots.flatMap((root) => walkFiles(root, ['.ts', '.tsx']));

// `/**` alone on its line, so a one-line `/** … */` fails; then at least one line of text.
const isMultiLine = (doc: string) => /^\/\*\*[ \t]*\r?\n/.test(doc) && /^\s*\* +\S/m.test(doc);

function offences(file: string): string[] {
    const sf = parseOnlyProject.addSourceFileAtPath(file);
    return [
        ...sf.getDescendantsOfKind(SyntaxKind.TypeAliasDeclaration),
        ...sf.getDescendantsOfKind(SyntaxKind.InterfaceDeclaration),
    ]
        .filter((d) => d.isExported())
        .filter((d) => {
            const doc = d.getJsDocs().at(-1);
            if (!doc || !isMultiLine(doc.getText())) return true;
            return doc.getEndLineNumber() + 1 !== d.getStartLineNumber();
        })
        .map((d) => `${file}:${d.getStartLineNumber()} ${d.getName()}`);
}

describe('type docs', () => {
    expect(files.length).toBeGreaterThan(0);

    it('every exported type has a multi-line doc comment directly above it', () => {
        expect(files.flatMap(offences)).toEqual([]);
    });
});
