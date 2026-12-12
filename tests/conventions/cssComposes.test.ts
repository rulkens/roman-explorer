/**
 * CSS-module order race: two single-class rules on one property tie on specificity, and the
 * production build may emit them in either order. So a class must not redeclare a property
 * set by a class it composes (shorthand and longhand count: `border` vs `border-color`), and
 * a class applied beside a composing class in one `cx(...)` call must not either. Opt-in
 * classes or custom properties (`--panel-fg`) carry the variation instead.
 *
 * Limits: only plain `.class` rules count (a `:hover` rule wins on specificity), and the
 * modifier case sees only classes joined in a `cx(...)` call, not a bare template string.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { SyntaxKind, Project } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { composedProps } from '../helpers/conventions/composedProps';
import { packageDirs } from '../helpers/conventions/packageDirs';
import { parseCssModule } from '../helpers/conventions/parseCssModule';
import { walkFiles } from '../helpers/conventions/walkFiles';
import { CSS_NON_SHORTHANDS } from './conventions.constants';

/** file -> why it may clash. Expected empty. */
const COMPOSES_LEDGER: ReadonlyMap<string, string> = new Map();

const roots = [...packageDirs('src'), 'tools'].filter((dir) => existsSync(dir));
const cssFiles = roots.flatMap((dir) => walkFiles(dir, ['.module.css']));
const tsxFiles = roots.flatMap((dir) => walkFiles(dir, ['.tsx']));

const longhandOf = (prop: string, shorthand: string) =>
    !CSS_NON_SHORTHANDS.includes(shorthand) && prop.startsWith(`${shorthand}-`);
const overlaps = (a: string, b: string) => a === b || longhandOf(a, b) || longhandOf(b, a);

function clashes(own: Iterable<string>, composed: Map<string, string>): string[] {
    return [...own].flatMap((prop) =>
        [...composed]
            .filter(([c]) => overlaps(prop, c))
            .map(([c, setter]) => `${prop} (vs ${c} in ${setter})`),
    );
}

function composerClashes(): Map<string, string[]> {
    const found = new Map<string, string[]>();
    for (const file of cssFiles)
        for (const [name, cls] of parseCssModule(file)) {
            const hits = clashes(cls.props, composedProps(file, name));
            if (hits.length)
                found.set(file, [
                    ...(found.get(file) ?? []),
                    `.${name} redeclares ${hits.join(', ')}`,
                ]);
        }
    return found;
}

/** For each `cx(styles.a, cond && styles.b)` call: the module file and the classes joined. */
function cxCalls(): { css: string; classes: string[] }[] {
    const project = new Project({
        useInMemoryFileSystem: false,
        skipAddingFilesFromTsConfig: true,
    });
    return tsxFiles.flatMap((tsx) => {
        const source = project.addSourceFileAtPath(tsx);
        const imp = source
            .getImportDeclarations()
            .find((d) => d.getModuleSpecifierValue().endsWith('.module.css'));
        const local = imp?.getDefaultImport()?.getText();
        if (!imp || !local) return [];
        const css = relative('.', resolve(dirname(tsx), imp.getModuleSpecifierValue()));
        return source
            .getDescendantsOfKind(SyntaxKind.CallExpression)
            .filter((call) => call.getExpression().getText() === 'cx')
            .map((call) => ({
                css,
                classes: call
                    .getDescendantsOfKind(SyntaxKind.PropertyAccessExpression)
                    .filter((p) => p.getExpression().getText() === local)
                    .map((p) => p.getName()),
            }));
    });
}

function modifierClashes(): Map<string, string[]> {
    const found = new Map<string, string[]>();
    for (const { css, classes } of cxCalls())
        for (const base of classes)
            for (const modifier of classes.filter((c) => c !== base)) {
                const own = parseCssModule(css).get(modifier)?.props ?? [];
                const hits = clashes(own, composedProps(css, base));
                if (hits.length)
                    found.set(css, [
                        ...(found.get(css) ?? []),
                        `.${modifier} beside .${base} redeclares ${hits.join(', ')}`,
                    ]);
            }
    return found;
}

describe('css module composes', () => {
    expect(cssFiles.length).toBeGreaterThan(0);

    it('no class redeclares a property its composed classes set, itself or as a cx modifier', () => {
        const found = composerClashes();
        for (const [file, reasons] of modifierClashes())
            found.set(file, [...(found.get(file) ?? []), ...reasons]);
        const unledgered = [...found].filter(([f]) => !COMPOSES_LEDGER.has(f));
        expect(unledgered.map(([f, reasons]) => `${f}: ${reasons.join('; ')}`)).toEqual([]);
        const stale = [...COMPOSES_LEDGER.keys()].filter((f) => !found.has(f));
        expect(stale).toEqual([]);
    });
});
