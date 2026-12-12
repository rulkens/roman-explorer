/**
 * A JSX `style` prop may only carry runtime values as CSS custom properties
 * (`style={{ '--fill': pct }}`); every other declaration lives in a CSS module. So the
 * attribute must be an object literal whose keys all start with `--`.
 */
import { existsSync } from 'node:fs';
import { Node, Project, SyntaxKind } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { packageDirs } from '../helpers/conventions/packageDirs';
import { walkFiles } from '../helpers/conventions/walkFiles';

/** file -> why it may use a plain inline style. Expected empty. */
const INLINE_STYLE_LEDGER: ReadonlyMap<string, string> = new Map();

const tsxFiles = packageDirs('src')
    .filter((dir) => existsSync(dir))
    .flatMap((dir) => walkFiles(dir, ['.tsx']));

function violations(): Map<string, string[]> {
    const project = new Project({ skipAddingFilesFromTsConfig: true });
    const found = new Map<string, string[]>();
    for (const file of tsxFiles) {
        const attrs = project
            .addSourceFileAtPath(file)
            .getDescendantsOfKind(SyntaxKind.JsxAttribute)
            .filter((a) => a.getNameNode().getText() === 'style');
        for (const attr of attrs) {
            let value = attr.getInitializer();
            if (Node.isJsxExpression(value)) value = value.getExpression();
            while (Node.isAsExpression(value)) value = value.getExpression();
            const bad = !Node.isObjectLiteralExpression(value)
                ? ['not an object literal']
                : value
                      .getProperties()
                      .map((p) => (Node.isPropertyAssignment(p) ? p.getName() : p.getText()))
                      .filter((name) => !name.replace(/^['"]/, '').startsWith('--'));
            if (bad.length)
                found.set(file, [
                    ...(found.get(file) ?? []),
                    `line ${attr.getStartLineNumber()}: ${bad.join(', ')}`,
                ]);
        }
    }
    return found;
}

describe('no inline styles', () => {
    expect(tsxFiles.length).toBeGreaterThan(0);

    it('style props set only --custom-properties', () => {
        const found = violations();
        const unledgered = [...found].filter(([f]) => !INLINE_STYLE_LEDGER.has(f));
        expect(unledgered.map(([f, reasons]) => `${f}: ${reasons.join('; ')}`)).toEqual([]);
        expect([...INLINE_STYLE_LEDGER.keys()].filter((f) => !found.has(f))).toEqual([]);
    });
});
