/**
 * Just enough CSS-module parsing for the composes sweep: top-level rules whose selector is
 * a plain `.class` (or a comma list of them), also inside `@media`. Pseudo-class and attribute
 * selectors are skipped on purpose: they win on specificity, so they cannot race a composed rule.
 */
import { readFileSync } from 'node:fs';

/**
 * One CSS-module class as the composes sweep sees it.
 * Merged over every plain rule that declares it, including those inside `@media`.
 */
export type CssClass = {
    /** Declared property names, custom properties included. */
    readonly props: Set<string>;
    /** One entry per `composes:` line; `from` is the path as written, null for same-file. */
    readonly composes: { readonly names: string[]; readonly from: string | null }[];
};

const PLAIN_CLASS = /^\.([\w-]+)$/;

export function parseCssModule(file: string): Map<string, CssClass> {
    const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const classes = new Map<string, CssClass>();
    parseInto(css, classes);
    return classes;
}

function parseInto(css: string, classes: Map<string, CssClass>): void {
    let depth = 0;
    let selector = '';
    let body = '';
    for (const ch of css) {
        if (ch === '{') {
            if (depth === 0) body = '';
            else body += ch;
            depth++;
        } else if (ch === '}') {
            depth--;
            if (depth === 0) addRule(classes, selector, body);
            else body += ch;
            if (depth === 0) selector = '';
        } else if (depth === 0) selector += ch;
        else body += ch;
    }
}

function addRule(classes: Map<string, CssClass>, selector: string, body: string): void {
    // A media query does not raise specificity, so its plain rules race like any other.
    if (selector.trim().startsWith('@media')) return parseInto(body, classes);
    const names = selector.split(',').map((s) => s.trim());
    if (!names.every((n) => PLAIN_CLASS.test(n)) || body.includes('{')) return;
    const declarations = body.split(';').map((d) => d.trim());
    for (const name of names.map((n) => PLAIN_CLASS.exec(n)![1])) {
        const cls = classes.get(name) ?? { props: new Set<string>(), composes: [] };
        for (const declaration of declarations) {
            const colon = declaration.indexOf(':');
            if (colon < 0) continue;
            const prop = declaration.slice(0, colon).trim();
            const value = declaration.slice(colon + 1).trim();
            if (prop === 'composes') {
                const [list, from] = value.split(/\s+from\s+/);
                const path = from ? from.replace(/['"]/g, '') : null;
                cls.composes.push({ names: list.split(/\s+/), from: path });
            } else cls.props.add(prop);
        }
        classes.set(name, cls);
    }
}
