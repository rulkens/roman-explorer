/**
 * Every declaration in a CSS file, at any depth (`@media`, `@supports`, `@position-try`, keyframes),
 * with the line it starts on and the reason of a `geometry: <why>` comment on its lines. At-rule
 * preludes and selectors are not declarations, so a media query's `640px` never shows up here.
 */
import { readFileSync } from 'node:fs';
import { CSS_GEOMETRY_MARKER } from '../../conventions/conventions.constants';

/**
 * One `property: value` from a CSS file, as the logical-property and raw-px sweeps see it.
 * `geometry` is the reason given in a geometry comment on any of its lines, or null.
 */
export type CssDeclaration = {
    readonly prop: string;
    readonly value: string;
    /** 1-based line the declaration starts on. */
    readonly line: number;
    readonly geometry: string | null;
};

export function cssDeclarations(file: string): CssDeclaration[] {
    const raw = readFileSync(file, 'utf8');
    const reasons = raw.split('\n').map((l) => CSS_GEOMETRY_MARKER.exec(l)?.[1] ?? null);
    // Blank the comments but keep their newlines, so offsets still map to lines.
    const css = raw.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
    const lineAt = (offset: number) => css.slice(0, offset).split('\n').length;
    const found: CssDeclaration[] = [];
    let start = 0;
    for (let i = 0; i < css.length; i++) {
        const ch = css[i];
        if (ch !== '{' && ch !== ';' && ch !== '}') continue;
        const chunk = css.slice(start, i);
        const colon = chunk.indexOf(':');
        if (ch !== '{' && colon > 0 && chunk.trim()) {
            const lead = chunk.length - chunk.trimStart().length;
            const first = lineAt(start + lead);
            const last = lineAt(i);
            found.push({
                prop: chunk.slice(0, colon).trim(),
                value: chunk.slice(colon + 1).trim(),
                line: first,
                geometry: reasons.slice(first - 1, last).find((r) => r !== null) ?? null,
            });
        }
        start = i + 1;
    }
    return found;
}
